import { nowUtc, type AiProviderTestResult } from "@mintaai/shared";
import { CoreServiceError } from "./errors";

export interface OpenAiChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatCompletionOptions {
  baseUrl: string;
  apiKey?: string | null;
  model: string;
  messages: OpenAiChatMessage[];
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

export interface ChatCompletionResponse {
  content: string;
  modelUsed: string;
}

function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, "");
}

function buildHeaders(apiKey?: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (apiKey && apiKey.trim().length > 0) {
    headers["Authorization"] = `Bearer ${apiKey.trim()}`;
  }
  return headers;
}

function scrubSecretFromError(message: string, apiKey?: string | null): string {
  if (!apiKey || apiKey.trim().length < 6) return message;
  return message.split(apiKey.trim()).join("[REDACTED]");
}

/**
 * Tests connectivity against an OpenAI-compatible provider via GET /models.
 */
export async function testOpenAiCompatibleConnection(params: {
  baseUrl: string;
  apiKey?: string | null;
  timeoutMs?: number;
}): Promise<AiProviderTestResult> {
  const started = Date.now();
  const baseUrl = normalizeBaseUrl(params.baseUrl);
  const timeoutMs = params.timeoutMs ?? 8000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${baseUrl}/models`, {
      method: "GET",
      headers: buildHeaders(params.apiKey),
      signal: controller.signal as RequestInit["signal"],
    });

    const latencyMs = Date.now() - started;
    if (!res.ok) {
      return {
        ok: false,
        status: "error",
        latencyMs,
        modelsFound: [],
        message: `Provider responded with HTTP ${res.status}`,
        testedAt: nowUtc(),
      };
    }

    const payload = (await res.json().catch(() => null)) as {
      data?: Array<{ id?: string }>;
    } | null;
    const modelsFound = Array.isArray(payload?.data)
      ? payload.data
          .map((m) => m.id)
          .filter((id): id is string => typeof id === "string" && id.length > 0)
          .slice(0, 50)
      : [];

    return {
      ok: true,
      status: "ok",
      latencyMs,
      modelsFound,
      message:
        modelsFound.length > 0
          ? `Connected (${modelsFound.length} models available)`
          : "Connected to provider endpoint",
      testedAt: nowUtc(),
    };
  } catch (err) {
    const latencyMs = Date.now() - started;
    const rawMsg =
      err instanceof Error
        ? err.name === "AbortError"
          ? `Connection timed out after ${timeoutMs}ms`
          : err.message
        : "Connection failed";
    return {
      ok: false,
      status: "error",
      latencyMs,
      modelsFound: [],
      message: scrubSecretFromError(rawMsg, params.apiKey),
      testedAt: nowUtc(),
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Sends a chat completion request to an OpenAI-compatible `/chat/completions` endpoint.
 */
export async function createOpenAiCompatibleCompletion(
  options: ChatCompletionOptions,
): Promise<ChatCompletionResponse> {
  const baseUrl = normalizeBaseUrl(options.baseUrl);
  const timeoutMs = options.timeoutMs ?? 45_000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: buildHeaders(options.apiKey),
      signal: controller.signal as RequestInit["signal"],
      body: JSON.stringify({
        model: options.model,
        messages: options.messages,
        temperature: options.temperature ?? 0.3,
        ...(options.maxTokens ? { max_tokens: options.maxTokens } : {}),
        stream: false,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      const safeErr = scrubSecretFromError(
        errText.slice(0, 300),
        options.apiKey,
      );
      throw new CoreServiceError(
        "INTERNAL_ERROR",
        `AI provider returned HTTP ${res.status}${safeErr ? `: ${safeErr}` : ""}`,
        502,
      );
    }

    const data = (await res.json()) as {
      model?: string;
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new CoreServiceError(
        "INTERNAL_ERROR",
        "AI provider returned an empty completion response",
        502,
      );
    }

    return {
      content,
      modelUsed: data.model ?? options.model,
    };
  } catch (err) {
    if (err instanceof CoreServiceError) throw err;
    const rawMsg =
      err instanceof Error
        ? err.name === "AbortError"
          ? `AI completion timed out after ${timeoutMs}ms`
          : err.message
        : "AI completion request failed";
    throw new CoreServiceError(
      "INTERNAL_ERROR",
      scrubSecretFromError(rawMsg, options.apiKey),
      502,
    );
  } finally {
    clearTimeout(timer);
  }
}

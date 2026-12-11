import { NextResponse } from "next/server";
import { CoreServiceError } from "@mintaai/core";
import { PathSecurityError, type SafeErrorResponse } from "@mintaai/shared";

const ALLOWED_LOCAL_HOST_RE =
  /^(?:127\.0\.0\.1|localhost|\[::1\])(?::(\d{1,5}))?$/;
const ALLOWED_LOCAL_ORIGIN_RE =
  /^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::(\d{1,5}))?$/;
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const ALLOWED_SEC_FETCH_SITES = new Set(["same-origin", "none"]);

function isValidOptionalPort(portText: string | undefined): boolean {
  if (portText === undefined) {
    return true;
  }
  const port = Number(portText);
  return Number.isInteger(port) && port >= 1 && port <= 65535;
}

export function isAllowedLocalHost(hostHeader: string | null): boolean {
  if (hostHeader === null || /[\r\n]/.test(hostHeader)) {
    return false;
  }
  const normalized = hostHeader.trim().toLowerCase();
  const match = ALLOWED_LOCAL_HOST_RE.exec(normalized);
  if (!match) {
    return false;
  }
  return isValidOptionalPort(match[1]);
}

export function isAllowedLocalOrigin(originHeader: string | null): boolean {
  if (originHeader === null || /[\r\n]/.test(originHeader)) {
    return false;
  }
  const normalized = originHeader.trim().toLowerCase();
  const match = ALLOWED_LOCAL_ORIGIN_RE.exec(normalized);
  if (!match) {
    return false;
  }
  return isValidOptionalPort(match[1]);
}

export interface LocalApiRequestValidationInput {
  method: string;
  host: string | null;
  origin: string | null;
  secFetchSite: string | null;
}

export type LocalApiRequestValidationResult =
  { ok: true } | { ok: false; status: 403; code: string; message: string };

export function validateLocalApiRequest(
  req: LocalApiRequestValidationInput,
): LocalApiRequestValidationResult {
  if (req.host !== null && !isAllowedLocalHost(req.host)) {
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN_HOST",
      message: "API requests are only permitted from loopback hosts",
    };
  }

  const method = req.method.toUpperCase();
  if (MUTATING_METHODS.has(method)) {
    if (req.origin !== null && !isAllowedLocalOrigin(req.origin)) {
      return {
        ok: false,
        status: 403,
        code: "FORBIDDEN_ORIGIN",
        message:
          "Mutating API requests from non-loopback origins are forbidden",
      };
    }

    if (req.secFetchSite !== null) {
      const site = req.secFetchSite.trim().toLowerCase();
      if (!ALLOWED_SEC_FETCH_SITES.has(site)) {
        return {
          ok: false,
          status: 403,
          code: "FORBIDDEN_CROSS_SITE",
          message:
            "Cross-site mutating requests to the local API are forbidden",
        };
      }
    }
  }

  return { ok: true };
}

function isCoreServiceErrorLike(err: unknown): err is {
  code: string;
  message: string;
  statusCode: number;
  details?: Record<string, unknown>;
  toSafeResponse?: () => SafeErrorResponse;
} {
  if (!err || typeof err !== "object") return false;
  const candidate = err as Record<string, unknown>;
  return (
    candidate.name === "CoreServiceError" &&
    typeof candidate.code === "string" &&
    typeof candidate.message === "string" &&
    typeof candidate.statusCode === "number"
  );
}

function isPathSecurityErrorLike(
  err: unknown,
): err is { code: string; message: string } {
  if (!err || typeof err !== "object") return false;
  const candidate = err as Record<string, unknown>;
  return (
    candidate.name === "PathSecurityError" &&
    typeof candidate.code === "string" &&
    typeof candidate.message === "string"
  );
}

export function handleApiError(err: unknown): NextResponse<SafeErrorResponse> {
  if (err instanceof CoreServiceError) {
    return NextResponse.json(err.toSafeResponse(), { status: err.statusCode });
  }

  if (isCoreServiceErrorLike(err)) {
    const safeBody: SafeErrorResponse =
      typeof err.toSafeResponse === "function"
        ? err.toSafeResponse()
        : {
            code: err.code,
            message: err.message,
            statusCode: err.statusCode,
            ...(err.details ? { details: err.details } : {}),
          };
    return NextResponse.json(safeBody, { status: err.statusCode });
  }

  if (err instanceof PathSecurityError || isPathSecurityErrorLike(err)) {
    return NextResponse.json(
      {
        code: err.code,
        message: err.message,
        statusCode: 400,
      },
      { status: 400 },
    );
  }

  if (err instanceof SyntaxError) {
    return NextResponse.json(
      {
        code: "INVALID_JSON",
        message: "Request body must be valid JSON",
        statusCode: 400,
      },
      { status: 400 },
    );
  }

  if (process.env.MINTAAI_LOG_INTERNAL_ERRORS === "1") {
    console.error("[mintaai-api-error]", err);
  }

  return NextResponse.json(
    {
      code: "INTERNAL_ERROR",
      message: "An unexpected internal error occurred",
      statusCode: 500,
    },
    { status: 500 },
  );
}

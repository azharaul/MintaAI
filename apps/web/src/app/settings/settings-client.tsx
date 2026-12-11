"use client";

import * as React from "react";
import {
  CheckCircle2,
  Cpu,
  Plus,
  PlugZap,
  Power,
  Save,
  ShieldCheck,
  Star,
  Trash2,
} from "lucide-react";
import type { ParsedSetting } from "@mintaai/core";
import type {
  AiProviderKind,
  AiProviderPublic,
  AiProviderTestResult,
} from "@mintaai/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FolderPickerInput } from "@/components/ui/folder-picker-input";
import { Input } from "@/components/ui/input";
import { ErrorState } from "@/components/ui/state-views";

const PROVIDER_PRESETS: Array<{
  label: string;
  name: string;
  kind: AiProviderKind;
  baseUrl: string;
  defaultModel: string;
}> = [
  {
    label: "Ollama (Local)",
    name: "Local Ollama",
    kind: "ollama",
    baseUrl: "http://127.0.0.1:11434/v1",
    defaultModel: "qwen2.5-coder:7b",
  },
  {
    label: "LM Studio (Local)",
    name: "Local LM Studio",
    kind: "lm_studio",
    baseUrl: "http://127.0.0.1:1234/v1",
    defaultModel: "local-model",
  },
  {
    label: "OpenRouter",
    name: "OpenRouter",
    kind: "openrouter",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "anthropic/claude-3.7-sonnet",
  },
  {
    label: "OpenAI",
    name: "OpenAI",
    kind: "openai",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4.1-mini",
  },
  {
    label: "Gemini (Compat)",
    name: "Google Gemini",
    kind: "gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    defaultModel: "gemini-2.5-pro",
  },
];

function findSettingValue(
  settings: ParsedSetting[],
  key: string,
  fallback: string,
): string {
  const found = settings.find((s) => s.key === key);
  if (!found || found.value === null || found.value === undefined) {
    return fallback;
  }
  return String(found.value);
}

export function SettingsClient({
  initialSettings,
  initialProviders,
}: {
  initialSettings: ParsedSetting[];
  initialProviders: AiProviderPublic[];
}) {
  const [settings, setSettings] = React.useState(initialSettings);
  const [providers, setProviders] = React.useState(initialProviders);

  // Workspace defaults
  const [defaultWorkspaceRoot, setDefaultWorkspaceRoot] = React.useState(() =>
    findSettingValue(initialSettings, "workspace.default_root", ""),
  );
  const [defaultBranch, setDefaultBranch] = React.useState(() =>
    findSettingValue(initialSettings, "workspace.default_branch", "main"),
  );
  const [saving, setSaving] = React.useState(false);
  const [savedNotice, setSavedNotice] = React.useState(false);

  // New AI provider form
  const [provName, setProvName] = React.useState("");
  const [provKind, setProvKind] =
    React.useState<AiProviderKind>("openai_compatible");
  const [provBaseUrl, setProvBaseUrl] = React.useState(
    "http://127.0.0.1:11434/v1",
  );
  const [provApiKey, setProvApiKey] = React.useState("");
  const [provModel, setProvModel] = React.useState("qwen2.5-coder:7b");
  const [creatingProvider, setCreatingProvider] = React.useState(false);
  const [testingId, setTestingId] = React.useState<string | null>(null);
  const [testFeedback, setTestFeedback] = React.useState<
    Record<string, AiProviderTestResult>
  >({});

  const [error, setError] = React.useState<string | null>(null);

  async function refreshProviders() {
    const res = await fetch("/api/providers", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { providers: AiProviderPublic[] };
      setProviders(data.providers);
    }
  }

  async function saveSetting(
    key: string,
    value: unknown,
    scope: "global" | "ui" | "workspace" | "security",
  ) {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value, scope }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message ?? `Failed to save ${key}`);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    setError(null);
    try {
      await saveSetting(
        "workspace.default_root",
        defaultWorkspaceRoot.trim(),
        "workspace",
      );
      await saveSetting(
        "workspace.default_branch",
        defaultBranch.trim() || "main",
        "workspace",
      );

      const res = await fetch("/api/settings", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { settings: ParsedSetting[] };
        setSettings(data.settings);
      }
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateProvider(e: React.FormEvent) {
    e.preventDefault();
    setCreatingProvider(true);
    setError(null);
    try {
      const res = await fetch("/api/providers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: provName.trim(),
          kind: provKind,
          baseUrl: provBaseUrl.trim(),
          apiKey: provApiKey.trim() || null,
          defaultModel: provModel.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "Failed to add AI provider");
        return;
      }
      setProvName("");
      setProvApiKey("");
      await refreshProviders();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to add AI provider",
      );
    } finally {
      setCreatingProvider(false);
    }
  }

  async function handleTestProvider(id: string) {
    setTestingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/providers/${id}/test`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "Provider test failed");
        return;
      }
      setTestFeedback((prev) => ({
        ...prev,
        [id]: data.result as AiProviderTestResult,
      }));
      await refreshProviders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Provider test failed");
    } finally {
      setTestingId(null);
    }
  }

  async function handleSetDefaultProvider(id: string) {
    setError(null);
    const res = await fetch(`/api/providers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.message ?? "Failed to update default provider");
      return;
    }
    await refreshProviders();
  }

  async function handleToggleProviderEnabled(provider: AiProviderPublic) {
    setError(null);
    const res = await fetch(`/api/providers/${provider.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isEnabled: !provider.isEnabled }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.message ?? "Failed to toggle provider state");
      return;
    }
    await refreshProviders();
  }

  async function handleDeleteProvider(id: string) {
    setError(null);
    const res = await fetch(`/api/providers/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setError(data.message ?? "Failed to delete provider");
      return;
    }
    await refreshProviders();
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="min-w-0">
        <h1 className="text-[length:var(--text-xl)] leading-[var(--leading-xl)] font-semibold tracking-tight text-[var(--text-primary)]">
          Settings
        </h1>
        <p className="mt-1 text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--text-subtext)]">
          Manage AI providers, local-first workspace defaults, and security
          guardrails.
        </p>
      </div>

      {error ? <ErrorState title="Action failed" message={error} /> : null}

      {/* AI Providers Section (Module N) */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Cpu
              className="h-4 w-4 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <CardTitle>AI Providers</CardTitle>
          </div>
          <CardDescription>
            Configure OpenAI-compatible endpoints (OpenAI, OpenRouter, Ollama,
            LM Studio, or local routers). API keys are stored locally and masked
            in all UI and API responses.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {providers.length === 0 ? (
            <p className="rounded-[var(--radius-md)] border border-dashed border-[var(--surface-1)] bg-[var(--bg-base)] p-4 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
              No AI providers configured yet. Add a local or cloud
              OpenAI-compatible endpoint below to enable the AI Planner and Chat
              Workspace.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {providers.map((p) => {
                const feedback = testFeedback[p.id];
                return (
                  <div
                    key={p.id}
                    className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--surface-0)] bg-[var(--bg-base)] p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="font-medium text-[var(--text-primary)]">
                          {p.name}
                        </span>
                        <Badge variant="outline" className="font-mono">
                          {p.kind}
                        </Badge>
                        {p.isDefault ? (
                          <Badge variant="primary">Default</Badge>
                        ) : null}
                        {!p.isEnabled ? (
                          <Badge variant="warning">Disabled</Badge>
                        ) : null}
                        <Badge
                          variant={
                            p.lastTestStatus === "ok"
                              ? "success"
                              : p.lastTestStatus === "error"
                                ? "danger"
                                : "secondary"
                          }
                        >
                          {p.lastTestStatus}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          isLoading={testingId === p.id}
                          onClick={() => handleTestProvider(p.id)}
                        >
                          <PlugZap className="h-3.5 w-3.5" aria-hidden="true" />
                          Test
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleProviderEnabled(p)}
                          title={
                            p.isEnabled
                              ? "Disable this provider without deleting it"
                              : "Re-enable this provider"
                          }
                        >
                          <Power className="h-3.5 w-3.5" aria-hidden="true" />
                          {p.isEnabled ? "Disable" : "Enable"}
                        </Button>
                        {!p.isDefault ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleSetDefaultProvider(p.id)}
                          >
                            <Star className="h-3.5 w-3.5" aria-hidden="true" />
                            Set Default
                          </Button>
                        ) : null}
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${p.name}`}
                          onClick={() => handleDeleteProvider(p.id)}
                        >
                          <Trash2
                            className="h-3.5 w-3.5 text-[var(--status-danger)]"
                            aria-hidden="true"
                          />
                        </Button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                      <span>URL: {p.baseUrl}</span>
                      <span>Model: {p.defaultModel}</span>
                      <span>Key: {p.apiKeyMasked ?? "none"}</span>
                    </div>

                    {feedback ? (
                      <p
                        className={`text-[length:var(--text-xs)] ${
                          feedback.ok
                            ? "text-[var(--status-success)]"
                            : "text-[var(--status-danger)]"
                        }`}
                      >
                        {feedback.message} ({feedback.latencyMs}ms)
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}

          <form
            onSubmit={handleCreateProvider}
            className="grid grid-cols-1 gap-3 rounded-[var(--radius-md)] border border-[var(--surface-0)] bg-[var(--bg-base)] p-3.5 sm:grid-cols-2"
          >
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[length:var(--text-xs)] font-semibold text-[var(--text-primary)]">
                Add AI Provider
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[var(--text-subtext)]">
                  Presets:
                </span>
                {PROVIDER_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setProvName(preset.name);
                      setProvKind(preset.kind);
                      setProvBaseUrl(preset.baseUrl);
                      setProvModel(preset.defaultModel);
                    }}
                    className="rounded border border-[var(--surface-1)] bg-[var(--bg-mantle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-subtext)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <Input
              required
              value={provName}
              onChange={(e) => setProvName(e.target.value)}
              placeholder="Display Name (e.g. Local Ollama)"
            />
            <select
              aria-label="Provider kind"
              value={provKind}
              onChange={(e) => setProvKind(e.target.value as AiProviderKind)}
              className="h-9 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-3 text-[length:var(--text-sm)] text-[var(--text-primary)]"
            >
              <option value="openai_compatible">openai_compatible</option>
              <option value="ollama">ollama</option>
              <option value="lm_studio">lm_studio</option>
              <option value="openai">openai</option>
              <option value="openrouter">openrouter</option>
              <option value="anthropic">anthropic</option>
              <option value="gemini">gemini</option>
            </select>
            <Input
              required
              value={provBaseUrl}
              onChange={(e) => setProvBaseUrl(e.target.value)}
              placeholder="Base URL (e.g. http://127.0.0.1:11434/v1)"
              className="font-mono"
            />
            <Input
              required
              value={provModel}
              onChange={(e) => setProvModel(e.target.value)}
              placeholder="Default Model (e.g. qwen2.5-coder:7b)"
              className="font-mono"
            />
            <Input
              type="password"
              value={provApiKey}
              onChange={(e) => setProvApiKey(e.target.value)}
              placeholder="API Key (optional for local Ollama/LM Studio)"
              className="font-mono"
            />
            <div className="flex items-center justify-end">
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={creatingProvider}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Provider
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Workspace Defaults + Security Posture */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Workspace Defaults</CardTitle>
            <CardDescription>
              Configure default local directories and Git branch naming
              conventions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                  Default Projects Root Directory
                </span>
                <FolderPickerInput
                  value={defaultWorkspaceRoot}
                  onChange={setDefaultWorkspaceRoot}
                  title="Select Default Projects Root Folder"
                  placeholder="Click Browse... to choose your default projects folder"
                />
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                  Default Git Branch
                </span>
                <Input
                  value={defaultBranch}
                  onChange={(e) => setDefaultBranch(e.target.value)}
                  placeholder="main"
                  className="font-mono"
                />
              </label>

              <div className="flex items-center justify-between pt-2">
                <div>
                  {savedNotice ? (
                    <span className="inline-flex items-center gap-1.5 text-[length:var(--text-xs)] text-[var(--status-success)]">
                      <CheckCircle2
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      Settings saved locally
                    </span>
                  ) : null}
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={saving}
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  Save Preferences
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="h-4 w-4 text-[var(--status-success)]"
                aria-hidden="true"
              />
              <CardTitle>Security Posture</CardTitle>
            </div>
            <CardDescription>Local-only guardrails</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5 text-[length:var(--text-xs)]">
            <div className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--surface-0)] bg-[var(--bg-base)] px-3 py-2">
              <span className="text-[var(--text-subtext)]">
                Network Binding
              </span>
              <Badge variant="success">localhost only</Badge>
            </div>
            <div className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--surface-0)] bg-[var(--bg-base)] px-3 py-2">
              <span className="text-[var(--text-subtext)]">
                Path Validation
              </span>
              <Badge variant="success">Canonical</Badge>
            </div>
            <div className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--surface-0)] bg-[var(--bg-base)] px-3 py-2">
              <span className="text-[var(--text-subtext)]">
                API Key Redaction
              </span>
              <Badge variant="success">Enforced</Badge>
            </div>
            <div className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--surface-0)] bg-[var(--bg-base)] px-3 py-2">
              <span className="text-[var(--text-subtext)]">Theme</span>
              <Badge variant="primary">Catppuccin Mocha</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Stored Settings ({settings.length})</CardTitle>
          <CardDescription>
            Raw key-value records currently stored in SQLite.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {settings.length === 0 ? (
            <p className="text-[length:var(--text-xs)] text-[var(--text-subtext)]">
              No custom settings saved yet.
            </p>
          ) : (
            <div className="divide-y divide-[var(--surface-0)] rounded-[var(--radius-md)] border border-[var(--surface-0)] bg-[var(--bg-base)]">
              {settings.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 text-[length:var(--text-xs)]"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-medium text-[var(--text-primary)]">
                      {item.key}
                    </span>
                    <Badge variant="outline">{item.scope}</Badge>
                  </div>
                  <span className="font-mono text-[var(--text-subtext)]">
                    {item.valueJson}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

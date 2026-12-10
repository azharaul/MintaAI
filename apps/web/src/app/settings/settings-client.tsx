"use client";

import * as React from "react";
import { CheckCircle2, Save, ShieldCheck } from "lucide-react";
import type { ParsedSetting } from "@mintaai/core";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ErrorState } from "@/components/ui/state-views";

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
}: {
  initialSettings: ParsedSetting[];
}) {
  const [settings, setSettings] = React.useState(initialSettings);
  const [defaultWorkspaceRoot, setDefaultWorkspaceRoot] = React.useState(() =>
    findSettingValue(initialSettings, "workspace.default_root", ""),
  );
  const [defaultBranch, setDefaultBranch] = React.useState(() =>
    findSettingValue(initialSettings, "workspace.default_branch", "main"),
  );
  const [saving, setSaving] = React.useState(false);
  const [savedNotice, setSavedNotice] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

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

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="min-w-0">
        <h1 className="text-[length:var(--text-xl)] leading-[var(--leading-xl)] font-semibold tracking-tight text-[var(--text-primary)]">
          Settings
        </h1>
        <p className="mt-1 text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--text-subtext)]">
          Local-first workspace defaults persisted in SQLite (`application_settings`).
        </p>
      </div>

      {error ? <ErrorState title="Save failed" message={error} /> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Workspace Defaults</CardTitle>
            <CardDescription>
              Configure default local directories and Git branch naming conventions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                  Default Projects Root Directory
                </span>
                <Input
                  value={defaultWorkspaceRoot}
                  onChange={(e) => setDefaultWorkspaceRoot(e.target.value)}
                  placeholder="e.g. D:\Development\N2N-Projects"
                  className="font-mono"
                />
              </label>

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
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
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
            <CardDescription>Phase 1 local-only guardrails</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5 text-[length:var(--text-xs)]">
            <div className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--surface-0)] bg-[var(--bg-base)] px-3 py-2">
              <span className="text-[var(--text-subtext)]">Network Binding</span>
              <Badge variant="success">localhost only</Badge>
            </div>
            <div className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--surface-0)] bg-[var(--bg-base)] px-3 py-2">
              <span className="text-[var(--text-subtext)]">Path Validation</span>
              <Badge variant="success">Canonical</Badge>
            </div>
            <div className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--surface-0)] bg-[var(--bg-base)] px-3 py-2">
              <span className="text-[var(--text-subtext)]">Git Remote URLs</span>
              <Badge variant="success">Sanitized</Badge>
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

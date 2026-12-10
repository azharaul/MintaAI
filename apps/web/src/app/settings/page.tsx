import { Keyboard, Terminal } from "lucide-react";
import { getServices } from "@/lib/server/services";
import { BackupPanel } from "./backup-panel";
import { SettingsClient } from "./settings-client";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { settings, providers, backups } = await getServices();
  const [initialSettings, initialProviders, initialBackups] = await Promise.all(
    [settings.listSettings(), providers.listProviders(), backups.listBackups()],
  );

  return (
    <div className="space-y-6">
      <SettingsClient
        initialSettings={initialSettings}
        initialProviders={initialProviders}
      />
      <BackupPanel initialBackups={initialBackups} />

      <section className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Keyboard className="h-4 w-4 text-[var(--color-mauve)]" />
          <h2 className="text-base font-semibold text-[var(--color-text)]">
            Operator Shortcuts &amp; Local CLI Reference
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2 text-xs">
          <div className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] p-3.5 space-y-2">
            <p className="font-semibold text-[var(--color-subtext1)]">
              Workspace Shortcuts &amp; Endpoints
            </p>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--color-subtext0)]">
                Global Command &amp; FTS5 Search
              </span>
              <kbd className="rounded border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-2 py-0.5 font-mono text-[var(--color-lavender)]">
                Ctrl + K
              </kbd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--color-subtext0)]">
                Toggle Sidebar Collapse
              </span>
              <kbd className="rounded border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-2 py-0.5 font-mono text-[var(--color-lavender)]">
                Ctrl + B
              </kbd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--color-subtext0)]">
                Keyboard Shortcuts &amp; Quick Jump
              </span>
              <kbd className="rounded border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-2 py-0.5 font-mono text-[var(--color-lavender)]">
                ?
              </kbd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--color-subtext0)]">
                Live MCP JSON-RPC 2.0 (8 tools)
              </span>
              <code className="font-mono text-[var(--color-teal)]">
                /api/mcp
              </code>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--color-subtext0)]">
                Activity Audit Export
              </span>
              <code className="font-mono text-[var(--color-teal)]">
                /api/activity/export?format=csv
              </code>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--color-subtext1)]">
              <Terminal className="h-3.5 w-3.5 text-[var(--color-sapphire)]" />
              <span>Headless Local CLI</span>
            </div>
            <pre className="overflow-x-auto rounded bg-[var(--color-crust)] p-2.5 font-mono text-[11px] text-[var(--color-subtext1)]">
              {`npx pnpm cli health
npx pnpm cli mcp-tools
npx pnpm cli backup
npx pnpm cli context <projectId>
npx pnpm cli handover <projectId>
npx pnpm cli evidence <projectId>
npx pnpm cli checkpoints <projectId>`}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}

import Link from "next/link";
import { ArrowRight, CheckCircle2, CircleDashed, Plug } from "lucide-react";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

const ACTION_LINK_BY_ID: Record<string, { href: string; label: string }> = {
  "ai-providers": { href: "/settings", label: "Configure in Settings" },
  "obsidian-vaults": { href: "/knowledge", label: "Open Knowledge Hub" },
  "zed-mcp": { href: "/agents", label: "Inspect MCP Bridge & AGENTS.md" },
  "local-git": { href: "/projects", label: "Manage Projects" },
  "sqlite-wal": { href: "/settings", label: "Manage Backups & Audit" },
};

export default async function IntegrationsPage() {
  const { workflows } = await getServices();
  const overview = await workflows.getIntegrationsOverview();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-text)]">
            Integrations &amp; Local Runtime
          </h1>
          <p className="mt-1 text-sm text-[var(--color-subtext0)]">
            Live local-first diagnostics across SQLite WAL, Zed MCP, Obsidian
            vaults, AI providers, and Git workspaces.
          </p>
        </div>
        <span className="text-xs text-[var(--color-overlay1)]">
          Checked {new Date(overview.checkedAt).toLocaleString()}
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {overview.items.map((item) => {
          const isOk =
            item.status === "healthy" || item.status === "configured";
          const link = ACTION_LINK_BY_ID[item.id];
          return (
            <div
              key={item.id}
              className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Plug className="h-4 w-4 text-[var(--color-mauve)]" />
                    <h2 className="text-sm font-semibold text-[var(--color-text)]">
                      {item.name}
                    </h2>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium uppercase ${
                      isOk
                        ? "bg-[var(--color-green)]/15 text-[var(--color-green)]"
                        : "bg-[var(--color-yellow)]/15 text-[var(--color-yellow)]"
                    }`}
                  >
                    {isOk ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <CircleDashed className="h-3 w-3" />
                    )}
                    {item.status}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-[var(--color-subtext1)]">
                  {item.summary}
                </p>

                {item.endpointOrPath && (
                  <p className="font-mono text-[11px] text-[var(--color-lavender)]">
                    {item.endpointOrPath}
                  </p>
                )}
              </div>

              {link && (
                <div>
                  <Link
                    href={link.href}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-sapphire)] hover:underline"
                  >
                    {link.label}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

import { getServices } from "@/lib/server/services";
import { BackupPanel } from "./backup-panel";
import { OperatorReferencePanel } from "./operator-reference-panel";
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
      <OperatorReferencePanel />
    </div>
  );
}

import { getServices } from "@/lib/server/services";
import { SettingsClient } from "./settings-client";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { settings, providers } = await getServices();
  const [initialSettings, initialProviders] = await Promise.all([
    settings.listSettings(),
    providers.listProviders(),
  ]);

  return (
    <SettingsClient
      initialSettings={initialSettings}
      initialProviders={initialProviders}
    />
  );
}

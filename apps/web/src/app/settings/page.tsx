import { getServices } from "@/lib/server/services";
import { SettingsClient } from "./settings-client";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { settings } = await getServices();
  const initialSettings = await settings.listSettings();

  return <SettingsClient initialSettings={initialSettings} />;
}

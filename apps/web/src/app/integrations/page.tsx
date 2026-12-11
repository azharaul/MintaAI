import { MCP_TOOLS } from "@mintaai/core";
import { getServices } from "@/lib/server/services";
import { IntegrationsClient } from "@/components/integrations/integrations-client";

export const dynamic = "force-dynamic";

export default async function IntegrationsPage() {
  const { workflows, backups } = await getServices();
  const [overview, backupList] = await Promise.all([
    workflows.getIntegrationsOverview(),
    backups.listBackups(),
  ]);

  return (
    <IntegrationsClient
      initialOverview={overview}
      backupCount={backupList.length}
      initialMcpToolCount={MCP_TOOLS.length}
    />
  );
}

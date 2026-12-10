import { PlannedFeatureView } from "@/components/planned/planned-feature-view";

export default function IntegrationsPage() {
  return (
    <PlannedFeatureView
      title="Integrations"
      phase="Planned in Phase 6"
      description="Local editor bridges, MCP server management, and external tool connectors."
      capabilities={[
        "Local-only MCP server registry and health diagnostics",
        "Editor integration hooks (Zed, VS Code, Cursor) with explicit opt-in permissions",
        "Workflow automation triggers and export pipelines",
      ]}
    />
  );
}

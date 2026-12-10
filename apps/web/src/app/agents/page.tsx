import { PlannedFeatureView } from "@/components/planned/planned-feature-view";

export default function AgentsPage() {
  return (
    <PlannedFeatureView
      title="Agents & Orchestration"
      phase="Planned in Phase 5"
      description="Multi-agent registry, task assignment contracts, and execution observability."
      capabilities={[
        "Subagent lane tracking with explicit allowed_paths boundaries",
        "Evidence-backed checkpoint and QA verification logs",
        "Live execution status and handover summaries",
      ]}
    />
  );
}

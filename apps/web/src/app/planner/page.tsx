import { PlannedFeatureView } from "@/components/planned/planned-feature-view";

export default function PlannerPage() {
  return (
    <PlannedFeatureView
      title="AI Planner"
      phase="Planned in Phase 3"
      description="Prompt-driven product discovery, architecture planning, and task decomposition."
      capabilities={[
        "Structured idea-to-PRD and architecture generation grounded in local project specs",
        "Automated task backlog decomposition with dependency tracking",
        "Human-in-the-loop approval before writing plans to Markdown or SQLite",
      ]}
    />
  );
}

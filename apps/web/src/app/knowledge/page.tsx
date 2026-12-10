import { PlannedFeatureView } from "@/components/planned/planned-feature-view";

export default function KnowledgePage() {
  return (
    <PlannedFeatureView
      title="Knowledge & Memory"
      phase="Planned in Phase 4"
      description="Obsidian-compatible Markdown knowledge base and SQLite FTS5 local search index."
      capabilities={[
        "Two-way Markdown reading and structured frontmatter parsing",
        "Derived full-text search index over project specs, ADRs, and notes",
        "Strict sensitive-path exclusion (.env, .git, .obsidian, private keys)",
      ]}
    />
  );
}

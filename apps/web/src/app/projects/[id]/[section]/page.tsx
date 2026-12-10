import { notFound } from "next/navigation";
import { PROJECT_SUB_NAV_ITEMS } from "@/components/shell/nav-config";
import { PlannedFeatureView } from "@/components/planned/planned-feature-view";

export default async function ProjectPlannedSectionPage({
  params,
}: {
  params: Promise<{ id: string; section: string }>;
}) {
  const { id, section } = await params;
  const matched = PROJECT_SUB_NAV_ITEMS.find(
    (item) => item.segment === `/${section}`,
  );

  if (!matched) {
    notFound();
  }

  return (
    <PlannedFeatureView
      title={`Project ${matched.label}`}
      phase={matched.plannedPhase ?? "Planned in Phase 2"}
      description={`Project-scoped ${matched.label.toLowerCase()} management will be activated in a future milestone.`}
      capabilities={[
        `Read and manage ${matched.label.toLowerCase()} records scoped to this project`,
        "Synchronize with local repository documentation and SQLite metadata",
        "Record all changes to the project activity log",
      ]}
      backHref={`/projects/${id}`}
      backLabel="Back to Project Overview"
    />
  );
}

import { getServices } from "@/lib/server/services";
import { ActivityClient } from "./activity-client";

export const dynamic = "force-dynamic";

export default async function ActivityPage() {
  const { activity, projects } = await getServices();
  const [initialActivities, allProjects] = await Promise.all([
    activity.listRecent({ limit: 100 }),
    projects.listProjects({ includeArchived: true }),
  ]);

  return (
    <ActivityClient
      initialActivities={initialActivities}
      projects={allProjects.map((p) => ({ id: p.id, name: p.name }))}
    />
  );
}

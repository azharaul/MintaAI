import { getServices } from "@/lib/server/services";
import { PlannerClient } from "./planner-client";

export const dynamic = "force-dynamic";

export default async function PlannerPage() {
  const { projects, providers, chat } = await getServices();
  const [allProjects, allProviders, initialThreads] = await Promise.all([
    projects.listProjects({ includeArchived: false }),
    providers.listProviders(),
    chat.listThreads(),
  ]);

  return (
    <PlannerClient
      projects={allProjects.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        hasWorkspacePath: Boolean(p.localWorkspacePath),
      }))}
      providers={allProviders}
      initialThreads={initialThreads}
    />
  );
}

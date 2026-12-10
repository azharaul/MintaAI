import { getServices } from "@/lib/server/services";
import { ProjectsClient } from "./projects-client";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const { projects } = await getServices();
  const initialProjects = await projects.listProjectsWithRepositories({
    includeArchived: true,
  });

  return <ProjectsClient initialProjects={initialProjects} />;
}

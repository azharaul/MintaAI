import { notFound } from "next/navigation";
import { getServices } from "@/lib/server/services";
import { ProjectDetailClient } from "./project-detail-client";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { projects, activity } = await getServices();
  const project = await projects.getProjectWithRepositories(id);

  if (!project) {
    notFound();
  }

  const recentActivity = await activity.listRecent({
    projectId: project.id,
    limit: 20,
  });

  return (
    <ProjectDetailClient
      initialProject={project}
      initialActivity={recentActivity}
    />
  );
}

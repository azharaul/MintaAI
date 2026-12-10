import { KnowledgeWorkspaceClient } from "@/components/knowledge/knowledge-workspace-client";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export default async function KnowledgePage() {
  const { projects, knowledge } = await getServices();
  const projectList = await projects.listProjects();
  const firstProjectId = projectList[0]?.id ?? "";

  const [initialMapping, initialNotes, initialMemories] = firstProjectId
    ? await Promise.all([
        knowledge.getVaultMapping(firstProjectId),
        knowledge.listNotes(firstProjectId),
        knowledge.listMemories({ projectId: firstProjectId }),
      ])
    : [null, [], await knowledge.listMemories()];

  return (
    <KnowledgeWorkspaceClient
      projects={projectList}
      initialProjectId={firstProjectId}
      initialMapping={initialMapping}
      initialNotes={initialNotes}
      initialMemories={initialMemories}
    />
  );
}

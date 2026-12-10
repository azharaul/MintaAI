import { KnowledgeWorkspaceClient } from "@/components/knowledge/knowledge-workspace-client";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export default async function KnowledgePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const resolvedParams = await searchParams;
  const initialSearchQuery = (resolvedParams.q ?? "").trim();

  const { projects, knowledge } = await getServices();
  const projectList = await projects.listProjects();
  const firstProjectId = projectList[0]?.id ?? "";

  const [initialMapping, initialNotes, initialMemories, initialSearchResults] =
    await Promise.all([
      firstProjectId
        ? knowledge.getVaultMapping(firstProjectId)
        : Promise.resolve(null),
      firstProjectId
        ? knowledge.listNotes(firstProjectId)
        : Promise.resolve([]),
      firstProjectId
        ? knowledge.listMemories({ projectId: firstProjectId })
        : knowledge.listMemories(),
      initialSearchQuery.length >= 2
        ? knowledge
            .searchKnowledge(initialSearchQuery, undefined, 25)
            .catch(() => [])
        : Promise.resolve([]),
    ]);

  return (
    <KnowledgeWorkspaceClient
      projects={projectList}
      initialProjectId={firstProjectId}
      initialMapping={initialMapping}
      initialNotes={initialNotes}
      initialMemories={initialMemories}
      initialSearchQuery={initialSearchQuery}
      initialSearchResults={initialSearchResults}
    />
  );
}

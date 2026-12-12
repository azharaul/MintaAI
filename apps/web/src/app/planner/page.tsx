import type { PlannerArtifactType } from "@mintaai/shared";
import { getServices } from "@/lib/server/services";
import type { SpecChecklistSummary } from "@/components/planner/document-checklist";
import { PlannerClient } from "./planner-client";

export const dynamic = "force-dynamic";

const VALID_ARTIFACTS = new Set<PlannerArtifactType>([
  "prd",
  "requirements",
  "architecture",
  "ui_ux",
  "tech_spec",
  "roadmap",
]);

export default async function PlannerPage({
  searchParams,
}: {
  searchParams: Promise<{
    projectId?: string;
    artifact?: string;
    welcome?: string;
    tab?: string;
  }>;
}) {
  const params = await searchParams;
  const { projects, providers, chat, specs, knowledge } = await getServices();
  const [allProjects, allProviders, initialThreads] = await Promise.all([
    projects.listProjects({ includeArchived: false }),
    providers.listProviders(),
    chat.listThreads(),
  ]);

  const projectExtras = await Promise.all(
    allProjects.map(async (p) => {
      const [docs, vaultMapping] = await Promise.all([
        specs.listByProject(p.id),
        knowledge.getVaultMapping(p.id),
      ]);
      const summary: SpecChecklistSummary[] = docs.map((d) => ({
        id: d.id,
        docType: d.docType,
        title: d.title,
        version: d.version,
        status: d.status,
        updatedAt: d.updatedAt,
      }));
      return {
        projectId: p.id,
        summary,
        vaultName: vaultMapping?.vaultName ?? null,
        vaultRootPath: vaultMapping?.vaultRootPath ?? null,
      };
    }),
  );

  const initialSpecsByProject: Record<string, SpecChecklistSummary[]> =
    Object.fromEntries(projectExtras.map((e) => [e.projectId, e.summary]));

  const vaultByProject = new Map(
    projectExtras.map((e) => [
      e.projectId,
      { vaultName: e.vaultName, vaultRootPath: e.vaultRootPath },
    ]),
  );

  const initialProjectId =
    params.projectId && allProjects.some((p) => p.id === params.projectId)
      ? params.projectId
      : undefined;

  const initialArtifact =
    params.artifact &&
    VALID_ARTIFACTS.has(params.artifact as PlannerArtifactType)
      ? (params.artifact as PlannerArtifactType)
      : undefined;

  return (
    <PlannerClient
      projects={allProjects.map((p) => {
        const vault = vaultByProject.get(p.id);
        return {
          id: p.id,
          name: p.name,
          slug: p.slug,
          hasWorkspacePath: Boolean(p.localWorkspacePath),
          localWorkspacePath: p.localWorkspacePath ?? null,
          vaultName: vault?.vaultName ?? null,
          vaultRootPath: vault?.vaultRootPath ?? null,
        };
      })}
      providers={allProviders}
      initialThreads={initialThreads}
      initialSpecsByProject={initialSpecsByProject}
      initialProjectId={initialProjectId}
      initialArtifact={initialArtifact}
      initialTab={params.tab === "chat" ? "chat" : "planner"}
      isWelcomeFlow={params.welcome === "1"}
    />
  );
}

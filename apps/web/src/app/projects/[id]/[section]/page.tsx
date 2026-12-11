import { notFound, redirect } from "next/navigation";
import type { SpecDocType } from "@mintaai/shared";
import { ProjectEvidenceClient } from "@/components/agents/project-evidence-client";
import { ProjectMemoryClient } from "@/components/knowledge/project-memory-client";
import { ProjectTasksClient } from "@/components/tasks/project-tasks-client";
import { ProjectWorkflowClient } from "@/components/workflow/project-workflow-client";
import { PlannedFeatureView } from "@/components/planned/planned-feature-view";
import { PROJECT_SUB_NAV_ITEMS } from "@/components/shell/nav-config";
import { ProjectSpecsClient } from "@/components/specs/project-specs-client";
import { ProjectUiUxWorkspace } from "@/components/specs/project-ui-ux-workspace";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

const SPEC_SECTION_MAP: Record<
  string,
  { title: string; docType: SpecDocType }
> = {
  specs: { title: "Specifications (PRD)", docType: "prd" },
  requirements: { title: "Requirements", docType: "requirements" },
  architecture: { title: "Architecture", docType: "architecture" },
  "ui-ux": { title: "UI/UX Specifications", docType: "ui_ux" },
  roadmap: { title: "Roadmap", docType: "roadmap" },
  decisions: { title: "Architecture Decisions (ADRs)", docType: "adr" },
};

export default async function ProjectSectionPage({
  params,
}: {
  params: Promise<{ id: string; section: string }>;
}) {
  const { id, section } = await params;

  if (section === "vault") {
    redirect("/knowledge");
  }

  const specSection = SPEC_SECTION_MAP[section];

  if (section === "ui-ux") {
    const { projects, specs, providers, knowledge } = await getServices();
    const project = await projects.getProjectById(id);
    if (!project) {
      notFound();
    }
    const [initialUiUxSpecs, allProjectSpecs, allProviders, vaultMapping] =
      await Promise.all([
        specs.listByProject(id, "ui_ux"),
        specs.listByProject(id),
        providers.listProviders(),
        knowledge.getVaultMapping(id),
      ]);
    return (
      <ProjectUiUxWorkspace
        project={{
          id: project.id,
          name: project.name,
          slug: project.slug,
          hasWorkspacePath: Boolean(project.localWorkspacePath),
          localWorkspacePath: project.localWorkspacePath ?? null,
          vaultName: vaultMapping?.vaultName ?? null,
          vaultRootPath: vaultMapping?.vaultRootPath ?? null,
        }}
        providers={allProviders}
        initialUiUxSpecs={initialUiUxSpecs}
        initialAllSpecs={allProjectSpecs.map((s) => ({
          id: s.id,
          docType: s.docType,
          title: s.title,
          version: s.version,
          status: s.status,
          updatedAt: s.updatedAt,
        }))}
      />
    );
  }

  if (specSection) {
    const { projects, specs } = await getServices();
    const project = await projects.getProjectById(id);
    if (!project) {
      notFound();
    }
    const initialSpecs = await specs.listByProject(id, specSection.docType);
    return (
      <ProjectSpecsClient
        projectId={project.id}
        projectName={project.name}
        hasWorkspacePath={Boolean(project.localWorkspacePath)}
        sectionTitle={specSection.title}
        defaultDocType={specSection.docType}
        initialSpecs={initialSpecs}
      />
    );
  }

  if (section === "tasks") {
    const { projects, tasks } = await getServices();
    const project = await projects.getProjectById(id);
    if (!project) {
      notFound();
    }
    const [initialMilestones, initialTasks, initialRecommendation] =
      await Promise.all([
        tasks.listMilestones(id),
        tasks.listTasks(id),
        tasks.recommendNextTask(id),
      ]);
    return (
      <ProjectTasksClient
        projectId={project.id}
        projectName={project.name}
        initialMilestones={initialMilestones}
        initialTasks={initialTasks}
        initialRecommendation={initialRecommendation}
      />
    );
  }

  if (section === "workflow") {
    const { projects, workflows } = await getServices();
    const project = await projects.getProjectById(id);
    if (!project) {
      notFound();
    }
    const [initialRuns, initialCheckpoints] = await Promise.all([
      workflows.listWorkflowRuns(id),
      workflows.listCheckpoints(id),
    ]);
    return (
      <ProjectWorkflowClient
        projectId={project.id}
        projectName={project.name}
        initialRuns={initialRuns}
        initialCheckpoints={initialCheckpoints}
      />
    );
  }

  if (section === "evidence") {
    const { projects, agents } = await getServices();
    const project = await projects.getProjectById(id);
    if (!project) {
      notFound();
    }
    const [initialEvidence, handover] = await Promise.all([
      agents.listEvidence(id),
      agents.generateZedHandover(id),
    ]);
    return (
      <ProjectEvidenceClient
        projectId={project.id}
        projectName={project.name}
        initialEvidence={initialEvidence}
        initialHandoverMd={handover.markdown}
        initialZedConfigJson={handover.zedMcpConfigJson}
      />
    );
  }

  if (section === "memory") {
    const { projects, knowledge } = await getServices();
    const project = await projects.getProjectById(id);
    if (!project) {
      notFound();
    }
    const initialMemories = await knowledge.listMemories({ projectId: id });
    return (
      <ProjectMemoryClient
        projectId={project.id}
        projectName={project.name}
        initialMemories={initialMemories}
      />
    );
  }

  const matched = PROJECT_SUB_NAV_ITEMS.find(
    (item) => item.segment === `/${section}`,
  );

  if (!matched) {
    notFound();
  }

  return (
    <PlannedFeatureView
      title={`Project ${matched.label}`}
      phase={matched.plannedPhase ?? "Planned in Phase 4"}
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

import { notFound, redirect } from "next/navigation";
import type { SpecDocType } from "@mintaai/shared";
import { ProjectEvidenceClient } from "@/components/agents/project-evidence-client";
import { ProjectMemoryClient } from "@/components/knowledge/project-memory-client";
import { ProjectTasksClient } from "@/components/tasks/project-tasks-client";
import { ProjectWorkflowClient } from "@/components/workflow/project-workflow-client";
import { PlannedFeatureView } from "@/components/planned/planned-feature-view";
import { PROJECT_SUB_NAV_ITEMS } from "@/components/shell/nav-config";
import { ProjectSpecsClient } from "@/components/specs/project-specs-client";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

const SPEC_SECTION_MAP: Record<
  string,
  { title: string; initialTab: "all" | SpecDocType }
> = {
  specs: { title: "Specifications", initialTab: "all" },
  prd: { title: "Specifications", initialTab: "prd" },
  requirements: { title: "Specifications", initialTab: "requirements" },
  architecture: { title: "Specifications", initialTab: "architecture" },
  "ui-ux": { title: "Specifications", initialTab: "ui_ux" },
  "tech-spec": { title: "Specifications", initialTab: "tech_spec" },
  roadmap: { title: "Specifications", initialTab: "roadmap" },
  decisions: { title: "Specifications", initialTab: "adr" },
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

  if (specSection) {
    const { projects, specs } = await getServices();
    const project = await projects.getProjectById(id);
    if (!project) {
      notFound();
    }
    const initialSpecs = await specs.listByProject(id);
    return (
      <ProjectSpecsClient
        key={`${project.id}:${specSection.initialTab}`}
        projectId={project.id}
        projectName={project.name}
        hasWorkspacePath={Boolean(project.localWorkspacePath)}
        sectionTitle={specSection.title}
        initialDocType={specSection.initialTab}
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

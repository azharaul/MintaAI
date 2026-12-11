import { getMcpEndpointUrl } from "@mintaai/core";
import { AgentsHubClient } from "@/components/agents/agents-hub-client";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export default async function AgentsPage() {
  const { projects, agents } = await getServices();
  const [projectList, initialSessions, initialSkills] = await Promise.all([
    projects.listProjects(),
    agents.listSessions(),
    agents.listSkills(),
  ]);

  return (
    <AgentsHubClient
      projects={projectList}
      initialSessions={initialSessions}
      initialSkills={initialSkills}
      mcpEndpointUrl={getMcpEndpointUrl()}
    />
  );
}

"use client";

import { useMemo, useState } from "react";
import {
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Play,
  Plug,
  Plus,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import type {
  AgentSession,
  AgentSessionStatus,
  Project,
  SkillRecord,
} from "@mintaai/shared";

interface AgentsHubClientProps {
  projects: Project[];
  initialSessions: AgentSession[];
  initialSkills: SkillRecord[];
  mcpEndpointUrl: string;
}

const SESSION_STATUSES: AgentSessionStatus[] = [
  "idle",
  "running",
  "blocked",
  "completed",
  "failed",
];

export function AgentsHubClient({
  projects,
  initialSessions,
  initialSkills,
  mcpEndpointUrl,
}: AgentsHubClientProps) {
  const [tab, setTab] = useState<"sessions" | "skills" | "mcp">("sessions");
  const [sessions, setSessions] = useState<AgentSession[]>(initialSessions);
  const [skills, setSkills] = useState<SkillRecord[]>(initialSkills);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // New Session form
  const [agentName, setAgentName] = useState("zed-lead-agent");
  const [role, setRole] = useState("fullstack-engineer");
  const [clientType, setClientType] = useState<
    "zed" | "mcp" | "web" | "cli" | "subagent"
  >("zed");
  const [sessionProjectId, setSessionProjectId] = useState(
    projects[0]?.id ?? "",
  );
  const [sessionSummary, setSessionSummary] = useState("");
  const [busySession, setBusySession] = useState(false);

  // New Skill form
  const [skillSlug, setSkillSlug] = useState("");
  const [skillName, setSkillName] = useState("");
  const [skillDesc, setSkillDesc] = useState("");
  const [skillBody, setSkillBody] = useState("");
  const [exportProjectId, setExportProjectId] = useState(
    projects.find((p) => Boolean(p.localWorkspacePath))?.id ?? "",
  );
  const [busySkill, setBusySkill] = useState(false);

  // Filters & copy states
  const [sessionStatusFilter, setSessionStatusFilter] = useState<
    "all" | AgentSessionStatus
  >("all");
  const [sessionQuery, setSessionQuery] = useState("");
  const [skillQuery, setSkillQuery] = useState("");
  const [copiedSkillId, setCopiedSkillId] = useState<string | null>(null);

  const filteredSessions = useMemo(() => {
    const needle = sessionQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      if (sessionStatusFilter !== "all" && s.status !== sessionStatusFilter) {
        return false;
      }
      if (needle.length > 0) {
        const hay =
          `${s.agentName} ${s.role} ${s.clientType} ${s.summary ?? ""}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [sessions, sessionStatusFilter, sessionQuery]);

  const filteredSkills = useMemo(() => {
    const needle = skillQuery.trim().toLowerCase();
    if (!needle) return skills;
    return skills.filter((sk) =>
      `${sk.slug} ${sk.name} ${sk.description}`.toLowerCase().includes(needle),
    );
  }, [skills, skillQuery]);

  async function handleCopySkillMd(sk: SkillRecord) {
    const md = `---\nname: ${sk.slug}\ndescription: ${sk.description}\n---\n\n# ${sk.name}\n\n${sk.instructionsMd}\n`;
    try {
      await navigator.clipboard.writeText(md);
      setCopiedSkillId(sk.id);
      setTimeout(() => setCopiedSkillId(null), 1600);
    } catch {
      // clipboard unavailable
    }
  }

  // MCP Inspector & Playground
  const [mcpOutput, setMcpOutput] = useState<string>("");
  const [mcpBusy, setMcpBusy] = useState(false);
  const [mcpToolName, setMcpToolName] = useState<string>(
    "mintaai_list_projects",
  );
  const [mcpArgsJson, setMcpArgsJson] = useState<string>("{}");
  const [copiedMcp, setCopiedMcp] = useState(false);

  // AGENTS.md Generator & Exporter
  const [agentsMdProjectId, setAgentsMdProjectId] = useState(
    projects[0]?.id ?? "",
  );
  const [agentsMdPreview, setAgentsMdPreview] = useState<string>("");
  const [agentsMdBusy, setAgentsMdBusy] = useState(false);
  const [copiedAgentsMd, setCopiedAgentsMd] = useState(false);

  function handleSelectMcpTool(name: string) {
    setMcpToolName(name);
    const defaultProj = projects[0]?.id ?? "";
    const templates: Record<string, Record<string, unknown>> = {
      mintaai_list_projects: {},
      mintaai_get_project: { projectId: defaultProj },
      mintaai_get_project_context: { projectId: defaultProj },
      mintaai_list_specifications: { projectId: defaultProj },
      mintaai_list_tasks: { projectId: defaultProj },
      mintaai_get_next_task: { projectId: defaultProj },
      mintaai_claim_task: { taskId: "", owner: "zed-agent" },
      mintaai_update_task_status: { taskId: "", status: "in_progress" },
      mintaai_analyze_impact: { taskId: "" },
      mintaai_search_knowledge: { query: "architecture", limit: 10 },
      mintaai_record_memory: {
        projectId: defaultProj,
        category: "convention",
        title: "Sample Convention",
        content: "Documented via MCP playground.",
      },
      mintaai_record_evidence: {
        projectId: defaultProj,
        kind: "build",
        status: "passed",
        summary: "Verified via MCP playground",
      },
      mintaai_get_handover_packet: { projectId: defaultProj },
      mintaai_list_checkpoints: { projectId: defaultProj },
      mintaai_record_checkpoint: {
        projectId: defaultProj,
        phase: "phase-8",
        summary: "Recorded checkpoint via MCP playground",
        verificationStatus: "verified",
      },
      mintaai_list_memories: { projectId: defaultProj },
      mintaai_create_memory: {
        projectId: defaultProj,
        category: "workflow_note",
        title: "MCP Session Note",
        content: "Recorded directly through MCP Playground.",
        verificationStatus: "agent_reported",
      },
      mintaai_list_workflows: { projectId: defaultProj },
      mintaai_create_workflow: {
        projectId: defaultProj,
        title: "Feature Delivery Run",
        phase: "phase-8",
        currentStep: "Verification pass",
      },
      mintaai_update_workflow: {
        runId: "wfl_replace_me",
        status: "completed",
        resumeNotes: "All checks verified.",
      },
      mintaai_create_task: {
        projectId: defaultProj,
        title: "Verify MCP lifecycle coverage",
        priority: "high",
        status: "ready",
        acceptanceCriteria: ["Automated tests pass"],
      },
      mintaai_release_task: {
        taskId: "",
        owner: "zed-agent",
      },
      mintaai_list_evidence: { projectId: defaultProj },
      mintaai_list_skills: { projectId: defaultProj },
    };
    setMcpArgsJson(JSON.stringify(templates[name] ?? {}, null, 2));
  }

  async function handleCallMcpTool() {
    setMcpBusy(true);
    setErrorMsg(null);
    let parsedArgs: Record<string, unknown> = {};
    try {
      parsedArgs = JSON.parse(mcpArgsJson || "{}") as Record<string, unknown>;
    } catch {
      setErrorMsg("Invalid JSON in MCP tool arguments.");
      setMcpBusy(false);
      return;
    }
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: "tools/call",
          params: {
            name: mcpToolName,
            arguments: parsedArgs,
          },
        }),
      });
      const json = await res.json();
      setMcpOutput(JSON.stringify(json, null, 2));
    } catch {
      setErrorMsg("Failed to invoke MCP tool.");
    } finally {
      setMcpBusy(false);
    }
  }

  async function handleCopyText(text: string, setter: (v: boolean) => void) {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      setTimeout(() => setter(false), 1600);
    } catch {
      // clipboard unavailable
    }
  }

  async function handlePreviewAgentsMd() {
    if (!agentsMdProjectId) return;
    setAgentsMdBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const res = await fetch(`/api/projects/${agentsMdProjectId}/agents-md`);
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.error?.message ?? "Failed to generate AGENTS.md");
      } else {
        setAgentsMdPreview(json.bundle?.markdown ?? "");
        setInfoMsg(
          `Generated AGENTS.md preview for ${json.bundle?.projectName ?? "project"}.`,
        );
      }
    } finally {
      setAgentsMdBusy(false);
    }
  }

  async function handleExportAgentsMd() {
    if (!agentsMdProjectId) return;
    setAgentsMdBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const res = await fetch(`/api/projects/${agentsMdProjectId}/agents-md`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.error?.message ?? "Failed to export AGENTS.md");
      } else {
        setInfoMsg(
          `Exported AGENTS.md (${json.exported?.bytes ?? 0} bytes) to ${json.exported?.exportedPath}`,
        );
      }
    } finally {
      setAgentsMdBusy(false);
    }
  }

  async function handleCreateSession(e: React.FormEvent) {
    e.preventDefault();
    setBusySession(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const res = await fetch("/api/agents/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: sessionProjectId || null,
          agentName: agentName.trim(),
          role: role.trim(),
          clientType,
          summary: sessionSummary.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message ?? "Failed to start session");
        return;
      }
      setSessions((prev) => [json.session, ...prev]);
      setSessionSummary("");
      setInfoMsg(`Started agent session "${json.session.agentName}".`);
    } catch {
      setErrorMsg("Network error starting agent session.");
    } finally {
      setBusySession(false);
    }
  }

  async function handleUpdateSessionStatus(
    id: string,
    status: AgentSessionStatus,
  ) {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/agents/sessions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (res.ok) {
        setSessions((prev) =>
          prev.map((s) => (s.id === id ? json.session : s)),
        );
      }
    } catch {
      setErrorMsg("Failed to update session status.");
    }
  }

  async function handleCreateSkill(e: React.FormEvent) {
    e.preventDefault();
    setBusySkill(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const res = await fetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: skillSlug.trim().toLowerCase(),
          name: skillName.trim(),
          description: skillDesc.trim(),
          instructionsMd: skillBody.trim(),
          tags: [],
          isEnabled: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message ?? "Failed to register skill");
        return;
      }
      setSkills((prev) => [json.skill, ...prev]);
      setSkillSlug("");
      setSkillName("");
      setSkillDesc("");
      setSkillBody("");
      setInfoMsg(`Registered skill "${json.skill.slug}".`);
    } catch {
      setErrorMsg("Network error registering skill.");
    } finally {
      setBusySkill(false);
    }
  }

  async function handleExportSkill(skillId: string) {
    if (!exportProjectId) {
      setErrorMsg(
        "Select a project with a configured local workspace path first.",
      );
      return;
    }
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const res = await fetch(`/api/skills/${skillId}/export`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: exportProjectId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message ?? "Export failed");
        return;
      }
      setInfoMsg(`Exported SKILL.md to ${json.exportedPath}`);
    } catch {
      setErrorMsg("Network error exporting skill.");
    }
  }

  async function handleDeleteSkill(skillId: string) {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/skills/${skillId}`, { method: "DELETE" });
      if (res.ok) {
        setSkills((prev) => prev.filter((s) => s.id !== skillId));
      }
    } catch {
      setErrorMsg("Failed to delete skill.");
    }
  }

  async function handleTestMcp(method: "initialize" | "tools/list") {
    setMcpBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method,
        }),
      });
      const json = await res.json();
      setMcpOutput(JSON.stringify(json, null, 2));
    } catch {
      setErrorMsg("Failed to call /api/mcp.");
    } finally {
      setMcpBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-text)]">
          Agents, Skills &amp; MCP Runtime
        </h1>
        <p className="mt-1 text-sm text-[var(--color-subtext0)]">
          Optional control center for connecting external coding agents (like
          Zed) to MintaAI. You don&apos;t need to fill anything here to use AI
          Planner.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3 text-xs text-[var(--color-subtext0)]">
          <div className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-3 py-2">
            <span className="font-semibold text-[var(--color-text)]">
              Agent Sessions:
            </span>{" "}
            Live status log of coding agents currently working on your tasks.
          </div>
          <div className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-3 py-2">
            <span className="font-semibold text-[var(--color-text)]">
              Skills Registry:
            </span>{" "}
            Optional reusable SOP checklists (exported as <code>SKILL.md</code>)
            so coding agents follow your exact habits.
          </div>
          <div className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-3 py-2">
            <span className="font-semibold text-[var(--color-text)]">
              MCP Bridge:
            </span>{" "}
            Local URL that lets Zed read your specs, tasks, and vault
            automatically.
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[var(--color-surface1)] pb-3">
        <button
          type="button"
          onClick={() => setTab("sessions")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium ${
            tab === "sessions"
              ? "bg-[var(--color-mauve)] text-[var(--color-crust)]"
              : "bg-[var(--color-surface0)] text-[var(--color-subtext1)] hover:bg-[var(--color-surface1)]"
          }`}
        >
          <Bot className="h-4 w-4" />
          Agent Sessions ({sessions.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("skills")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium ${
            tab === "skills"
              ? "bg-[var(--color-mauve)] text-[var(--color-crust)]"
              : "bg-[var(--color-surface0)] text-[var(--color-subtext1)] hover:bg-[var(--color-surface1)]"
          }`}
        >
          <Sparkles className="h-4 w-4" />
          Skills Registry ({skills.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("mcp")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium ${
            tab === "mcp"
              ? "bg-[var(--color-mauve)] text-[var(--color-crust)]"
              : "bg-[var(--color-surface0)] text-[var(--color-subtext1)] hover:bg-[var(--color-surface1)]"
          }`}
        >
          <Plug className="h-4 w-4" />
          MCP Bridge (/api/mcp)
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-[var(--color-red)]/40 bg-[var(--color-red)]/10 px-4 py-3 text-sm text-[var(--color-red)]"
        >
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {infoMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-[var(--color-green)]/40 bg-[var(--color-green)]/10 px-4 py-3 text-sm text-[var(--color-green)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{infoMsg}</span>
        </div>
      )}

      {tab === "sessions" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateSession}
            className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5 space-y-3 lg:col-span-5"
          >
            <h2 className="text-base font-semibold text-[var(--color-text)]">
              Register Agent Session
            </h2>
            <input
              type="text"
              required
              aria-label="Agent name"
              value={agentName}
              onChange={(e) => setAgentName(e.target.value)}
              placeholder="Agent name"
              className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-sm text-[var(--color-text)]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                aria-label="Agent role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Role"
                className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
              />
              <select
                aria-label="Agent client type"
                value={clientType}
                onChange={(e) =>
                  setClientType(
                    e.target.value as
                      "zed" | "mcp" | "web" | "cli" | "subagent",
                  )
                }
                className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
              >
                <option value="zed">Zed</option>
                <option value="mcp">MCP Client</option>
                <option value="subagent">Subagent</option>
                <option value="cli">CLI</option>
                <option value="web">Web</option>
              </select>
            </div>
            <select
              aria-label="Session project scope"
              value={sessionProjectId}
              onChange={(e) => setSessionProjectId(e.target.value)}
              className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
            >
              <option value="">Workspace-wide</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              aria-label="Session focus or objective"
              value={sessionSummary}
              onChange={(e) => setSessionSummary(e.target.value)}
              placeholder="Focus / current objective"
              className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
            />
            <button
              type="submit"
              disabled={busySession}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--color-mauve)] px-4 py-2 text-sm font-medium text-[var(--color-crust)] hover:opacity-90 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {busySession ? "Starting..." : "Start Session"}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-3 space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-overlay1)]" />
                <input
                  type="text"
                  aria-label="Filter agent sessions"
                  value={sessionQuery}
                  onChange={(e) => setSessionQuery(e.target.value)}
                  placeholder="Filter sessions by agent, role, client, or focus..."
                  className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] py-1.5 pl-8 pr-3 text-xs text-[var(--color-text)] placeholder:text-[var(--color-overlay0)]"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(["all", ...SESSION_STATUSES] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setSessionStatusFilter(st)}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-medium capitalize transition-colors ${
                        sessionStatusFilter === st
                          ? "bg-[var(--color-mauve)] text-[var(--color-crust)]"
                          : "bg-[var(--color-surface0)] text-[var(--color-subtext0)] hover:bg-[var(--color-surface1)]"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-[var(--color-overlay1)]">
                  {filteredSessions.length} / {sessions.length}
                </span>
              </div>
            </div>

            {sessions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-surface1)] p-8 text-center text-sm text-[var(--color-subtext0)]">
                No agent sessions recorded yet.
              </div>
            ) : filteredSessions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-surface1)] p-8 text-center text-sm text-[var(--color-subtext0)]">
                No agent sessions match the current filters.
              </div>
            ) : (
              filteredSessions.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--color-text)]">
                        {s.agentName}
                      </span>
                      <span className="rounded bg-[var(--color-surface0)] px-2 py-0.5 text-[11px] capitalize text-[var(--color-lavender)]">
                        {s.clientType}
                      </span>
                      <span className="text-xs text-[var(--color-subtext0)]">
                        {s.role}
                      </span>
                    </div>
                    {s.summary && (
                      <p className="mt-1 text-xs text-[var(--color-subtext1)]">
                        {s.summary}
                      </p>
                    )}
                    <p className="mt-1 text-[11px] text-[var(--color-overlay1)]">
                      Heartbeat: {new Date(s.lastHeartbeatAt).toLocaleString()}
                    </p>
                  </div>

                  <select
                    aria-label="Session status"
                    value={s.status}
                    onChange={(e) =>
                      handleUpdateSessionStatus(
                        s.id,
                        e.target.value as AgentSessionStatus,
                      )
                    }
                    className="rounded border border-[var(--color-surface1)] bg-[var(--color-base)] px-2 py-1 text-xs text-[var(--color-text)]"
                  >
                    {SESSION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "skills" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateSkill}
            className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5 space-y-3 lg:col-span-5"
          >
            <h2 className="text-base font-semibold text-[var(--color-text)]">
              Create Reusable Skill
            </h2>
            <input
              type="text"
              required
              aria-label="Skill slug"
              value={skillSlug}
              onChange={(e) => setSkillSlug(e.target.value)}
              placeholder="kebab-case-slug (e.g., verify-release)"
              className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 font-mono text-xs text-[var(--color-text)]"
            />
            <input
              type="text"
              required
              aria-label="Skill display name"
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              placeholder="Display Name"
              className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-sm text-[var(--color-text)]"
            />
            <input
              type="text"
              required
              aria-label="Skill short description"
              value={skillDesc}
              onChange={(e) => setSkillDesc(e.target.value)}
              placeholder="Short description"
              className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
            />
            <textarea
              required
              rows={5}
              aria-label="Skill Markdown instructions"
              value={skillBody}
              onChange={(e) => setSkillBody(e.target.value)}
              placeholder="Markdown instructions for the agent..."
              className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 font-mono text-xs text-[var(--color-text)]"
            />
            <button
              type="submit"
              disabled={busySkill}
              className="w-full rounded-lg bg-[var(--color-teal)] px-4 py-2 text-sm font-medium text-[var(--color-crust)] hover:opacity-90 disabled:opacity-50"
            >
              {busySkill ? "Saving..." : "Register Skill"}
            </button>
          </form>

          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[var(--color-text)]">
                Registered Skills
              </h2>
              <select
                aria-label="Skill export target project"
                value={exportProjectId}
                onChange={(e) => setExportProjectId(e.target.value)}
                className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-3 py-1.5 text-xs text-[var(--color-text)]"
              >
                <option value="">Export target project...</option>
                {projects
                  .filter((p) => Boolean(p.localWorkspacePath))
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-overlay1)]" />
              <input
                type="text"
                aria-label="Filter registered skills"
                value={skillQuery}
                onChange={(e) => setSkillQuery(e.target.value)}
                placeholder="Filter skills by slug, name, or description..."
                className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-mantle)] py-1.5 pl-8 pr-3 text-xs text-[var(--color-text)] placeholder:text-[var(--color-overlay0)]"
              />
            </div>

            {skills.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-surface1)] p-8 text-center text-sm text-[var(--color-subtext0)]">
                No skills registered yet.
              </div>
            ) : filteredSkills.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-surface1)] p-8 text-center text-sm text-[var(--color-subtext0)]">
                No skills match &ldquo;{skillQuery}&rdquo;.
              </div>
            ) : (
              filteredSkills.map((sk) => (
                <div
                  key={sk.id}
                  className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs text-[var(--color-mauve)]">
                        {sk.slug}
                      </span>
                      <h3 className="text-sm font-semibold text-[var(--color-text)]">
                        {sk.name}
                      </h3>
                      <p className="text-xs text-[var(--color-subtext0)]">
                        {sk.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopySkillMd(sk)}
                        className="inline-flex items-center gap-1 rounded border border-[var(--color-surface1)] px-2.5 py-1 text-xs text-[var(--color-text)] hover:bg-[var(--color-surface0)]"
                      >
                        {copiedSkillId === sk.id ? (
                          <Check className="h-3.5 w-3.5 text-[var(--color-green)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedSkillId === sk.id ? "Copied" : "Copy MD"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportSkill(sk.id)}
                        className="inline-flex items-center gap-1 rounded border border-[var(--color-surface1)] px-2.5 py-1 text-xs text-[var(--color-sapphire)] hover:bg-[var(--color-surface0)]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Export SKILL.md
                      </button>
                      <button
                        type="button"
                        aria-label="Delete skill"
                        onClick={() => handleDeleteSkill(sk.id)}
                        className="rounded p-1.5 text-[var(--color-overlay1)] hover:text-[var(--color-red)]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "mcp" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--color-text)]">
                  Live MCP JSON-RPC 2.0 Endpoint
                </h2>
                <p className="font-mono text-xs text-[var(--color-lavender)]">
                  POST {mcpEndpointUrl}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={mcpBusy}
                  onClick={() => handleTestMcp("initialize")}
                  className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-3 py-1.5 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface1)]"
                >
                  Test initialize
                </button>
                <button
                  type="button"
                  disabled={mcpBusy}
                  onClick={() => handleTestMcp("tools/list")}
                  className="rounded-lg bg-[var(--color-mauve)] px-3 py-1.5 text-xs font-medium text-[var(--color-crust)] hover:opacity-90"
                >
                  Call tools/list
                </button>
              </div>
            </div>

            {/* Interactive MCP tools/call Playground */}
            <div className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--color-text)]">
                  MCP Tool Playground (tools/call)
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Select MCP tool"
                    value={mcpToolName}
                    onChange={(e) => handleSelectMcpTool(e.target.value)}
                    className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-2.5 py-1 text-xs font-mono text-[var(--color-text)]"
                  >
                    <option value="mintaai_list_projects">
                      mintaai_list_projects
                    </option>
                    <option value="mintaai_get_project">
                      mintaai_get_project
                    </option>
                    <option value="mintaai_get_project_context">
                      mintaai_get_project_context
                    </option>
                    <option value="mintaai_list_specifications">
                      mintaai_list_specifications
                    </option>
                    <option value="mintaai_list_tasks">
                      mintaai_list_tasks
                    </option>
                    <option value="mintaai_get_next_task">
                      mintaai_get_next_task
                    </option>
                    <option value="mintaai_claim_task">
                      mintaai_claim_task
                    </option>
                    <option value="mintaai_update_task_status">
                      mintaai_update_task_status
                    </option>
                    <option value="mintaai_analyze_impact">
                      mintaai_analyze_impact
                    </option>
                    <option value="mintaai_search_knowledge">
                      mintaai_search_knowledge
                    </option>
                    <option value="mintaai_record_memory">
                      mintaai_record_memory
                    </option>
                    <option value="mintaai_record_evidence">
                      mintaai_record_evidence
                    </option>
                    <option value="mintaai_get_handover_packet">
                      mintaai_get_handover_packet
                    </option>
                    <option value="mintaai_list_checkpoints">
                      mintaai_list_checkpoints
                    </option>
                    <option value="mintaai_record_checkpoint">
                      mintaai_record_checkpoint
                    </option>
                    <option value="mintaai_list_memories">
                      mintaai_list_memories
                    </option>
                    <option value="mintaai_create_memory">
                      mintaai_create_memory
                    </option>
                    <option value="mintaai_list_workflows">
                      mintaai_list_workflows
                    </option>
                    <option value="mintaai_create_workflow">
                      mintaai_create_workflow
                    </option>
                    <option value="mintaai_update_workflow">
                      mintaai_update_workflow
                    </option>
                    <option value="mintaai_create_task">
                      mintaai_create_task
                    </option>
                    <option value="mintaai_release_task">
                      mintaai_release_task
                    </option>
                    <option value="mintaai_list_evidence">
                      mintaai_list_evidence
                    </option>
                    <option value="mintaai_list_skills">
                      mintaai_list_skills
                    </option>
                  </select>
                  <button
                    type="button"
                    disabled={mcpBusy}
                    onClick={handleCallMcpTool}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-teal)] px-3 py-1 text-xs font-semibold text-[var(--color-crust)] hover:opacity-90 disabled:opacity-50"
                  >
                    <Play className="h-3 w-3" aria-hidden="true" />
                    Run Tool
                  </button>
                </div>
              </div>
              <textarea
                aria-label="MCP tool JSON arguments"
                rows={3}
                value={mcpArgsJson}
                onChange={(e) => setMcpArgsJson(e.target.value)}
                placeholder='{"projectId": "..."}'
                className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-crust)] p-2.5 font-mono text-xs text-[var(--color-subtext1)]"
              />
            </div>

            {mcpOutput && (
              <div className="space-y-1.5">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleCopyText(mcpOutput, setCopiedMcp)}
                    className="inline-flex items-center gap-1 rounded border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-2 py-1 text-[11px] text-[var(--color-text)] hover:bg-[var(--color-surface1)]"
                  >
                    {copiedMcp ? (
                      <Check className="h-3 w-3 text-[var(--color-green)]" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    {copiedMcp ? "Copied JSON" : "Copy JSON"}
                  </button>
                </div>
                <pre className="max-h-96 overflow-auto rounded-lg border border-[var(--color-surface1)] bg-[var(--color-crust)] p-4 font-mono text-xs text-[var(--color-subtext1)]">
                  {mcpOutput}
                </pre>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--color-text)]">
                  Project AGENTS.md Generator
                </h2>
                <p className="text-xs text-[var(--color-subtext0)]">
                  Synthesize verified memories, enabled skills, next task, and
                  Zed MCP config into a repo-ready AGENTS.md.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Select project for AGENTS.md"
                  value={agentsMdProjectId}
                  onChange={(e) => setAgentsMdProjectId(e.target.value)}
                  className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-1.5 text-xs text-[var(--color-text)]"
                >
                  {projects.length === 0 ? (
                    <option value="">No projects registered</option>
                  ) : (
                    projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))
                  )}
                </select>
                <button
                  type="button"
                  disabled={agentsMdBusy || !agentsMdProjectId}
                  onClick={handlePreviewAgentsMd}
                  className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-3 py-1.5 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface1)] disabled:opacity-50"
                >
                  Preview AGENTS.md
                </button>
                <button
                  type="button"
                  disabled={agentsMdBusy || !agentsMdProjectId}
                  onClick={handleExportAgentsMd}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-mauve)] px-3 py-1.5 text-xs font-medium text-[var(--color-crust)] hover:opacity-90 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export to Workspace
                </button>
              </div>
            </div>

            {agentsMdPreview && (
              <div className="space-y-1.5">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(agentsMdPreview, setCopiedAgentsMd)
                    }
                    className="inline-flex items-center gap-1 rounded border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-2 py-1 text-[11px] text-[var(--color-text)] hover:bg-[var(--color-surface1)]"
                  >
                    {copiedAgentsMd ? (
                      <Check className="h-3 w-3 text-[var(--color-green)]" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    {copiedAgentsMd ? "Copied AGENTS.md" : "Copy AGENTS.md"}
                  </button>
                </div>
                <pre className="max-h-96 overflow-auto rounded-lg border border-[var(--color-surface1)] bg-[var(--color-crust)] p-4 font-mono text-xs text-[var(--color-subtext1)]">
                  {agentsMdPreview}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

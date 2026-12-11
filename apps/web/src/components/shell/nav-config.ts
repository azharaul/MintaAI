import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BookOpen,
  Bot,
  CheckSquare,
  Compass,
  Cpu,
  FileText,
  FolderKanban,
  GitBranch,
  Layers,
  LayoutDashboard,
  Palette,
  Plug,
  Scale,
  Settings,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  plannedPhase?: string;
  description?: string;
}

export const WORKSPACE_NAV_ITEMS: NavItem[] = [
  {
    id: "overview",
    label: "Overview",
    href: "/",
    icon: LayoutDashboard,
    description: "Workspace summary, active projects, and quick checks",
  },
  {
    id: "projects",
    label: "Projects",
    href: "/projects",
    icon: FolderKanban,
    description: "Manage registered local repositories and projects",
  },
  {
    id: "planner",
    label: "AI Planner",
    href: "/planner",
    icon: Sparkles,
    description:
      "Grill-Me idea interview, step-by-step PRD/spec checklist, and project chat",
  },
  {
    id: "knowledge",
    label: "Knowledge",
    href: "/knowledge",
    icon: BookOpen,
    description: "Obsidian vault sync, FTS5 note search, and persistent memory",
  },
  {
    id: "agents",
    label: "Agents",
    href: "/agents",
    icon: Bot,
    description:
      "Agent sessions, reusable skills registry, and live MCP bridge",
  },
  {
    id: "activity",
    label: "Activity",
    href: "/activity",
    icon: Activity,
    description: "Audit trail, project events, and workspace timeline",
  },
  {
    id: "integrations",
    label: "Integrations",
    href: "/integrations",
    icon: Plug,
    description:
      "Live health of Zed MCP, Obsidian, AI providers, Git, and SQLite",
  },
  {
    id: "settings",
    label: "Settings",
    href: "/settings",
    icon: Settings,
    description: "Workspace preferences, local defaults, and security status",
  },
];

export type ProjectSubNavGroup = "Plan" | "Build" | "Knowledge & Proof";

export interface ProjectSubNavItem {
  id: string;
  label: string;
  segment: string;
  icon: LucideIcon;
  group: ProjectSubNavGroup;
  plannedPhase?: string;
  description?: string;
}

export const PROJECT_SUB_NAV_GROUPS: ProjectSubNavGroup[] = [
  "Plan",
  "Build",
  "Knowledge & Proof",
];

export const PROJECT_SUB_NAV_ITEMS: ProjectSubNavItem[] = [
  {
    id: "project-overview",
    label: "Overview",
    segment: "",
    icon: LayoutDashboard,
    group: "Plan",
    description: "Project summary, document checklist, folders, and Git repos",
  },
  {
    id: "requirements",
    label: "Requirements",
    segment: "/requirements",
    icon: FileText,
    group: "Plan",
    description: "Functional and non-functional requirements specs",
  },
  {
    id: "architecture",
    label: "Architecture",
    segment: "/architecture",
    icon: Layers,
    group: "Plan",
    description: "System design, data boundaries, and technical specs",
  },
  {
    id: "ui-ux",
    label: "UI/UX",
    segment: "/ui-ux",
    icon: Palette,
    group: "Plan",
    description: "Interface design guidelines and user flow documents",
  },
  {
    id: "roadmap",
    label: "Roadmap",
    segment: "/roadmap",
    icon: Compass,
    group: "Plan",
    description: "Phased milestones and delivery timeline",
  },
  {
    id: "tasks",
    label: "Tasks",
    segment: "/tasks",
    icon: CheckSquare,
    group: "Build",
    description: "Track implementation tasks, priorities, and blockers",
  },
  {
    id: "workflow",
    label: "Workflow",
    segment: "/workflow",
    icon: Workflow,
    group: "Build",
    description: "Git checkpoints, handovers, and release readiness",
  },
  {
    id: "decisions",
    label: "Decisions",
    segment: "/decisions",
    icon: Scale,
    group: "Knowledge & Proof",
    description: "Architecture Decision Records (ADRs) and key trade-offs",
  },
  {
    id: "memory",
    label: "Memory",
    segment: "/memory",
    icon: Cpu,
    group: "Knowledge & Proof",
    description: "Verified facts and rules shared with coding agents",
  },
  {
    id: "evidence",
    label: "Evidence",
    segment: "/evidence",
    icon: ShieldCheck,
    group: "Knowledge & Proof",
    description: "Verification checklist, test proofs, and Zed handover",
  },
];

export function extractProjectIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/projects\/([^/]+)/);
  if (!match || !match[1]) {
    return null;
  }
  return match[1];
}

export { GitBranch };

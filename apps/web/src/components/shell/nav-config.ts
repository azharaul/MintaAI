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
    plannedPhase: "Planned in Phase 3",
    description: "Prompt-driven task breakdown and planning",
  },
  {
    id: "knowledge",
    label: "Knowledge",
    href: "/knowledge",
    icon: BookOpen,
    plannedPhase: "Planned in Phase 4",
    description: "Shared specs, memory index, and project references",
  },
  {
    id: "agents",
    label: "Agents",
    href: "/agents",
    icon: Bot,
    plannedPhase: "Planned in Phase 5",
    description: "Subagent lanes, capabilities, and execution status",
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
    plannedPhase: "Planned in Phase 6",
    description: "Connected editors, MCP servers, and local providers",
  },
  {
    id: "settings",
    label: "Settings",
    href: "/settings",
    icon: Settings,
    description: "Workspace preferences, local defaults, and security status",
  },
];

export interface ProjectSubNavItem {
  id: string;
  label: string;
  segment: string;
  icon: LucideIcon;
  plannedPhase?: string;
}

export const PROJECT_SUB_NAV_ITEMS: ProjectSubNavItem[] = [
  {
    id: "project-overview",
    label: "Overview",
    segment: "",
    icon: LayoutDashboard,
  },
  {
    id: "requirements",
    label: "Requirements",
    segment: "/requirements",
    icon: FileText,
    plannedPhase: "Planned in Phase 2",
  },
  {
    id: "architecture",
    label: "Architecture",
    segment: "/architecture",
    icon: Layers,
    plannedPhase: "Planned in Phase 2",
  },
  {
    id: "ui-ux",
    label: "UI/UX",
    segment: "/ui-ux",
    icon: Palette,
    plannedPhase: "Planned in Phase 2",
  },
  {
    id: "tasks",
    label: "Tasks",
    segment: "/tasks",
    icon: CheckSquare,
    plannedPhase: "Planned in Phase 2",
  },
  {
    id: "roadmap",
    label: "Roadmap",
    segment: "/roadmap",
    icon: Compass,
    plannedPhase: "Planned in Phase 2",
  },
  {
    id: "decisions",
    label: "Decisions",
    segment: "/decisions",
    icon: Scale,
    plannedPhase: "Planned in Phase 2",
  },
  {
    id: "memory",
    label: "Memory",
    segment: "/memory",
    icon: Cpu,
    plannedPhase: "Planned in Phase 4",
  },
  {
    id: "evidence",
    label: "Evidence",
    segment: "/evidence",
    icon: ShieldCheck,
    plannedPhase: "Planned in Phase 5",
  },
  {
    id: "workflow",
    label: "Workflow",
    segment: "/workflow",
    icon: Workflow,
    plannedPhase: "Planned in Phase 6",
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

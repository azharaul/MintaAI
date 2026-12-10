import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export interface GlobalSearchResultItem {
  id: string;
  kind: "project" | "task" | "note" | "memory";
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawQuery = (searchParams.get("q") ?? "").trim();

    if (rawQuery.length < 2) {
      return NextResponse.json({ query: rawQuery, results: [] satisfies GlobalSearchResultItem[] });
    }

    const qLower = rawQuery.toLowerCase();
    const { projects, tasks, knowledge } = await getServices();

    const [allProjects, allMemories, ftsNotes] = await Promise.all([
      projects.listProjectsWithRepositories({ includeArchived: true }),
      knowledge.listMemories(),
      knowledge.searchKnowledge(rawQuery, undefined, 6).catch(() => []),
    ]);

    const projectNameById = new Map(allProjects.map((p) => [p.id, p.name]));

    // 1. Matching projects
    const matchedProjects: GlobalSearchResultItem[] = allProjects
      .filter(
        (p) =>
          p.name.toLowerCase().includes(qLower) ||
          p.slug.toLowerCase().includes(qLower) ||
          (p.description?.toLowerCase().includes(qLower) ?? false),
      )
      .slice(0, 5)
      .map((p) => ({
        id: `project:${p.id}`,
        kind: "project",
        title: p.name,
        subtitle: p.description?.trim() || `${p.slug} · ${p.repositories.length} repo(s)`,
        href: `/projects/${p.id}`,
        badge: p.status,
      }));

    // 2. Matching tasks across projects
    const taskLists = await Promise.all(
      allProjects.slice(0, 20).map((p) => tasks.listTasks(p.id).catch(() => [])),
    );
    const matchedTasks: GlobalSearchResultItem[] = taskLists
      .flat()
      .filter(
        (t) =>
          t.title.toLowerCase().includes(qLower) ||
          (t.description?.toLowerCase().includes(qLower) ?? false) ||
          t.status.toLowerCase().includes(qLower),
      )
      .slice(0, 6)
      .map((t) => ({
        id: `task:${t.id}`,
        kind: "task",
        title: t.title,
        subtitle: `${projectNameById.get(t.projectId) ?? "Project"} · ${t.priority} priority`,
        href: `/projects/${t.projectId}/tasks`,
        badge: t.status.replace("_", " "),
      }));

    // 3. Matching Obsidian FTS5 notes
    const matchedNotes: GlobalSearchResultItem[] = ftsNotes.slice(0, 6).map((note) => ({
      id: `note:${note.noteId}`,
      kind: "note",
      title: note.title,
      subtitle: `${projectNameById.get(note.projectId) ?? "Vault"} · ${note.relativePath}`,
      href: `/knowledge?q=${encodeURIComponent(rawQuery)}`,
      badge: "note",
    }));

    // 4. Matching persistent memories
    const matchedMemories: GlobalSearchResultItem[] = allMemories
      .filter(
        (m) =>
          m.title.toLowerCase().includes(qLower) ||
          m.content.toLowerCase().includes(qLower) ||
          m.category.toLowerCase().includes(qLower),
      )
      .slice(0, 5)
      .map((m) => ({
        id: `memory:${m.id}`,
        kind: "memory",
        title: m.title,
        subtitle: `${m.projectId ? (projectNameById.get(m.projectId) ?? "Project") : "Workspace"} · ${m.category.replace("_", " ")}`,
        href: m.projectId ? `/projects/${m.projectId}/memory` : "/knowledge",
        badge: m.verificationStatus.replace("_", " "),
      }));

    return NextResponse.json({
      query: rawQuery,
      results: [
        ...matchedProjects,
        ...matchedTasks,
        ...matchedNotes,
        ...matchedMemories,
      ],
    });
  } catch (err) {
    return handleApiError(err);
  }
}

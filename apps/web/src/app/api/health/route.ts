import { NextResponse } from "next/server";
import { MCP_TOOLS } from "@mintaai/core";
import { nowUtc } from "@mintaai/shared";
import { getServices } from "@/lib/server/services";
import { handleApiError } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { db } = await getServices();
    const [
      journalRes,
      projectCountRes,
      taskCountRes,
      specCountRes,
      noteCountRes,
      memoryCountRes,
      evidenceCountRes,
      checkpointCountRes,
      skillCountRes,
    ] = await Promise.all([
      db.$client.execute("PRAGMA journal_mode;"),
      db.$client.execute("SELECT COUNT(*) AS count FROM projects;"),
      db.$client.execute("SELECT COUNT(*) AS count FROM tasks;"),
      db.$client.execute("SELECT COUNT(*) AS count FROM specifications;"),
      db.$client.execute("SELECT COUNT(*) AS count FROM knowledge_notes;"),
      db.$client.execute("SELECT COUNT(*) AS count FROM memory_items;"),
      db.$client.execute(
        "SELECT COUNT(*) AS count FROM verification_evidence;",
      ),
      db.$client.execute("SELECT COUNT(*) AS count FROM checkpoints;"),
      db.$client.execute("SELECT COUNT(*) AS count FROM skills;"),
    ]);

    const journalMode = String(
      journalRes.rows[0]?.journal_mode ?? "unknown",
    ).toLowerCase();

    return NextResponse.json({
      status: "ok",
      service: "mintaai-web",
      database: "connected",
      journalMode,
      uptimeSeconds: Math.round(process.uptime()),
      counts: {
        projects: Number(projectCountRes.rows[0]?.count ?? 0),
        tasks: Number(taskCountRes.rows[0]?.count ?? 0),
        specifications: Number(specCountRes.rows[0]?.count ?? 0),
        knowledgeNotes: Number(noteCountRes.rows[0]?.count ?? 0),
        memories: Number(memoryCountRes.rows[0]?.count ?? 0),
        evidenceRuns: Number(evidenceCountRes.rows[0]?.count ?? 0),
        checkpoints: Number(checkpointCountRes.rows[0]?.count ?? 0),
        skills: Number(skillCountRes.rows[0]?.count ?? 0),
        mcpTools: MCP_TOOLS.length,
      },
      timestamp: nowUtc(),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

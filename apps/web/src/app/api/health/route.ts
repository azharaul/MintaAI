import { NextResponse } from "next/server";
import { nowUtc } from "@mintaai/shared";
import { getServices } from "@/lib/server/services";
import { handleApiError } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { db } = await getServices();
    const [journalRes, projectCountRes, taskCountRes, memoryCountRes] =
      await Promise.all([
        db.$client.execute("PRAGMA journal_mode;"),
        db.$client.execute("SELECT COUNT(*) AS count FROM projects;"),
        db.$client.execute("SELECT COUNT(*) AS count FROM tasks;"),
        db.$client.execute("SELECT COUNT(*) AS count FROM memory_items;"),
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
        memories: Number(memoryCountRes.rows[0]?.count ?? 0),
        mcpTools: 8,
      },
      timestamp: nowUtc(),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

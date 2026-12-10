import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

function csvCell(value: string | null | undefined): string {
  let str = String(value ?? "");
  // Mitigate spreadsheet formula injection (OWASP CSV Injection defense)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (
    str.includes(",") ||
    str.includes('"') ||
    str.includes("\n") ||
    str.includes("\r")
  ) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const format = (searchParams.get("format") ?? "json").toLowerCase();
    const projectId = searchParams.get("projectId") || undefined;

    const { activity } = await getServices();
    const rows = await activity.listRecent({ projectId, limit: 500 });
    const stamp = new Date().toISOString().slice(0, 10);

    if (format === "csv") {
      const header = [
        "id",
        "createdAt",
        "projectId",
        "actorType",
        "action",
        "entityType",
        "entityId",
        "summary",
      ];
      const lines = [
        header.join(","),
        ...rows.map((r) =>
          [
            r.id,
            r.createdAt,
            r.projectId ?? "",
            r.actorType,
            r.action,
            r.entityType,
            r.entityId ?? "",
            r.summary,
          ]
            .map(csvCell)
            .join(","),
        ),
      ];
      return new NextResponse(lines.join("\n"), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="mintaai-activity-${stamp}.csv"`,
        },
      });
    }

    return new NextResponse(
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          count: rows.length,
          activities: rows,
        },
        null,
        2,
      ),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="mintaai-activity-${stamp}.json"`,
        },
      },
    );
  } catch (err) {
    return handleApiError(err);
  }
}

import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { backups } = await getServices();
    const snapshot = await backups.exportRedactedSnapshot();
    return new NextResponse(JSON.stringify(snapshot, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="mintaai-snapshot.json"',
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

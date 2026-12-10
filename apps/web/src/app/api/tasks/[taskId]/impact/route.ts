import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ taskId: string }> },
) {
  try {
    const { taskId } = await context.params;
    const { tasks } = await getServices();
    const impact = await tasks.analyzeTaskImpact(taskId);
    return NextResponse.json({ impact });
  } catch (err) {
    return handleApiError(err);
  }
}

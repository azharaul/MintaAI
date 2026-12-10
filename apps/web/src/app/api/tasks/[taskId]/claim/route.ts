import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  context: { params: Promise<{ taskId: string }> },
) {
  try {
    const { taskId } = await context.params;
    const body = await req.json();
    const { tasks } = await getServices();
    const task = await tasks.claimTask(taskId, body);
    return NextResponse.json({ task });
  } catch (err) {
    return handleApiError(err);
  }
}

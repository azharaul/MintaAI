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
    let owner: string | undefined;
    try {
      const body = await req.json();
      if (body && typeof body.owner === "string") {
        owner = body.owner;
      }
    } catch {
      // empty body allowed
    }
    const { tasks } = await getServices();
    const task = await tasks.releaseTask(taskId, owner);
    return NextResponse.json({ task });
  } catch (err) {
    return handleApiError(err);
  }
}

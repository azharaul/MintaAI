import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ runId: string }> },
) {
  try {
    const { runId } = await context.params;
    const body = await req.json();
    const { workflows } = await getServices();
    const run = await workflows.updateWorkflowRun(runId, body);
    return NextResponse.json({ run });
  } catch (err) {
    return handleApiError(err);
  }
}

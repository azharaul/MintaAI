import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { workflows } = await getServices();
    const runs = await workflows.listWorkflowRuns(id);
    return NextResponse.json({ runs });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const { workflows } = await getServices();
    const run = await workflows.createWorkflowRun(id, body);
    return NextResponse.json({ run }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(req.url);
    const taskId = searchParams.get("taskId") ?? undefined;
    const { agents } = await getServices();
    const evidence = await agents.listEvidence(id, taskId);
    return NextResponse.json({ evidence });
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
    const { agents } = await getServices();
    const record = await agents.recordEvidence(id, body);
    return NextResponse.json({ evidence: record }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

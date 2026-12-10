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
    const checkpoints = await workflows.listCheckpoints(id);
    return NextResponse.json({ checkpoints });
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
    const checkpoint = await workflows.createCheckpoint(id, body);
    return NextResponse.json({ checkpoint }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

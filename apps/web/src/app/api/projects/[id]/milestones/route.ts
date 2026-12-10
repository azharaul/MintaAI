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
    const { tasks } = await getServices();
    const milestones = await tasks.listMilestones(id);
    return NextResponse.json({ milestones });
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
    const { tasks } = await getServices();
    const milestone = await tasks.createMilestone(id, body);
    return NextResponse.json({ milestone }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

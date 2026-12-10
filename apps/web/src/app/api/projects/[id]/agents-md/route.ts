import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { agents } = await getServices();
    const bundle = await agents.generateAgentsMd(id);
    return NextResponse.json({ bundle });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { agents } = await getServices();
    const exported = await agents.exportAgentsMdToWorkspace(id);
    return NextResponse.json({ exported });
  } catch (err) {
    return handleApiError(err);
  }
}

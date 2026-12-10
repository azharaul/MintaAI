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
    const packet = await agents.getProjectContextPacket(id);
    return NextResponse.json({ context: packet });
  } catch (err) {
    return handleApiError(err);
  }
}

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
    const { agents } = await getServices();
    const handover = await agents.generateZedHandover(id);
    return NextResponse.json({ handover });
  } catch (err) {
    return handleApiError(err);
  }
}

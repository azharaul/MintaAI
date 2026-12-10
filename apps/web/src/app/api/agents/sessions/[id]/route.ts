import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const { agents } = await getServices();
    const session = await agents.updateSession(id, body);
    return NextResponse.json({ session });
  } catch (err) {
    return handleApiError(err);
  }
}

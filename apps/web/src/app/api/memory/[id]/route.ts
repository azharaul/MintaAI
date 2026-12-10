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
    const { knowledge } = await getServices();
    const memory = await knowledge.updateMemory(id, body);
    return NextResponse.json({ memory });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { knowledge } = await getServices();
    await knowledge.deleteMemory(id);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}

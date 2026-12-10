import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { knowledge } = await getServices();
    const summary = await knowledge.syncVault(id);
    return NextResponse.json({ summary });
  } catch (err) {
    return handleApiError(err);
  }
}

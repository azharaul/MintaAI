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
    const { knowledge } = await getServices();
    const mapping = await knowledge.getVaultMapping(id);
    return NextResponse.json({ mapping });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const { knowledge } = await getServices();
    const mapping = await knowledge.configureVault(id, body);
    return NextResponse.json({ mapping });
  } catch (err) {
    return handleApiError(err);
  }
}

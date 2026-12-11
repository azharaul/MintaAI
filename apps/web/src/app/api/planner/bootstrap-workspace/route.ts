import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const { planner } = await getServices();
    const body = await request.json();
    const result = await planner.bootstrapWorkspaceFromSpecs(body, {
      signal: request.signal,
    });
    return NextResponse.json({ result }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const { planner } = await getServices();
    const body = await request.json();
    const drafts = await planner.generateBundle(body, {
      signal: request.signal,
    });
    return NextResponse.json({ drafts });
  } catch (err) {
    return handleApiError(err);
  }
}

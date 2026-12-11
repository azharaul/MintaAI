import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { activity } = await getServices();
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId") ?? undefined;
    const limitRaw = searchParams.get("limit");
    const limit = limitRaw ? Number.parseInt(limitRaw, 10) : 50;

    const items = await activity.listRecent({
      ...(projectId ? { projectId } : {}),
      limit: Number.isFinite(limit) ? limit : 50,
    });

    return NextResponse.json({ activities: items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { activity } = await getServices();
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId") ?? undefined;
    const result = await activity.clear(projectId);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

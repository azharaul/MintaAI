import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") ?? "";
    const projectId = searchParams.get("projectId") ?? undefined;
    const limitParam = searchParams.get("limit");
    const limit = limitParam
      ? Math.min(100, Math.max(1, Number(limitParam) || 25))
      : 25;

    const { knowledge } = await getServices();
    const results = q.trim()
      ? await knowledge.searchKnowledge(q, projectId, limit)
      : [];
    return NextResponse.json({ results });
  } catch (err) {
    return handleApiError(err);
  }
}

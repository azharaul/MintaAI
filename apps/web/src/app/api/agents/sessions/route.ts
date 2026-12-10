import { NextResponse } from "next/server";
import { agentSessionStatusSchema } from "@mintaai/shared";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId") ?? undefined;
    const rawStatus = searchParams.get("status") ?? undefined;
    let status: ReturnType<typeof agentSessionStatusSchema.parse> | undefined;
    if (rawStatus) {
      const parsed = agentSessionStatusSchema.safeParse(rawStatus);
      if (parsed.success) status = parsed.data;
    }

    const { agents } = await getServices();
    const sessions = await agents.listSessions({ projectId, status });
    return NextResponse.json({ sessions });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { agents } = await getServices();
    const session = await agents.createSession(body);
    return NextResponse.json({ session }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

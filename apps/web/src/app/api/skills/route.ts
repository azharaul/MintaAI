import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId") ?? undefined;
    const { agents } = await getServices();
    const skills = await agents.listSkills(projectId);
    return NextResponse.json({ skills });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { agents } = await getServices();
    const skill = await agents.createSkill(body);
    return NextResponse.json({ skill }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const projectId = typeof body?.projectId === "string" ? body.projectId : "";
    if (!projectId) {
      return NextResponse.json(
        {
          code: "VALIDATION_ERROR",
          message: "projectId is required to export a skill",
          statusCode: 400,
        },
        { status: 400 },
      );
    }
    const { agents } = await getServices();
    const result = await agents.exportSkillToWorkspace(id, projectId);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  context: { params: Promise<{ taskId: string }> },
) {
  try {
    const { taskId } = await context.params;
    const body = await req.json();
    const { tasks } = await getServices();
    const task = await tasks.addDependency(taskId, body);
    return NextResponse.json({ task }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ taskId: string }> },
) {
  try {
    const { taskId } = await context.params;
    const { searchParams } = new URL(req.url);
    const dependsOnTaskId = searchParams.get("dependsOnTaskId");
    if (!dependsOnTaskId) {
      return NextResponse.json(
        {
          code: "VALIDATION_ERROR",
          message: "dependsOnTaskId query parameter is required",
          statusCode: 400,
        },
        { status: 400 },
      );
    }
    const { tasks } = await getServices();
    const task = await tasks.removeDependency(taskId, dependsOnTaskId);
    return NextResponse.json({ task });
  } catch (err) {
    return handleApiError(err);
  }
}

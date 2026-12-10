import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ taskId: string }> },
) {
  try {
    const { taskId } = await context.params;
    const { tasks } = await getServices();
    const task = await tasks.getTaskById(taskId);
    if (!task) {
      return NextResponse.json(
        { code: "NOT_FOUND", message: "Task not found", statusCode: 404 },
        { status: 404 },
      );
    }
    return NextResponse.json({ task });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ taskId: string }> },
) {
  try {
    const { taskId } = await context.params;
    const body = await req.json();
    const { tasks } = await getServices();
    const task = await tasks.updateTask(taskId, body);
    return NextResponse.json({ task });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ taskId: string }> },
) {
  try {
    const { taskId } = await context.params;
    const { tasks } = await getServices();
    await tasks.deleteTask(taskId);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}

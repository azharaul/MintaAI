import { NextResponse } from "next/server";
import { taskStatusSchema } from "@mintaai/shared";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(req.url);
    const rawStatus = searchParams.get("status") ?? undefined;
    const milestoneId = searchParams.get("milestoneId") ?? undefined;

    let status: ReturnType<typeof taskStatusSchema.parse> | undefined;
    if (rawStatus) {
      const parsed = taskStatusSchema.safeParse(rawStatus);
      if (!parsed.success) {
        return NextResponse.json(
          {
            code: "VALIDATION_ERROR",
            message: `Unsupported task status "${rawStatus}"`,
            statusCode: 400,
          },
          { status: 400 },
        );
      }
      status = parsed.data;
    }

    const { tasks } = await getServices();
    const items = await tasks.listTasks(id, { status, milestoneId });
    return NextResponse.json({ tasks: items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const { tasks } = await getServices();
    const task = await tasks.createTask(id, body);
    return NextResponse.json({ task }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

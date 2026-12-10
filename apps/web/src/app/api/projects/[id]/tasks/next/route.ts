import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { tasks } = await getServices();
    const recommendation = await tasks.recommendNextTask(id);
    return NextResponse.json({ recommendation });
  } catch (err) {
    return handleApiError(err);
  }
}

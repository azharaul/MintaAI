import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ threadId: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { threadId } = await context.params;
    const { chat } = await getServices();
    const data = await chat.getThreadWithMessages(threadId);
    if (!data) {
      return NextResponse.json(
        {
          code: "NOT_FOUND",
          message: `Chat thread "${threadId}" was not found`,
          statusCode: 404,
        },
        { status: 404 },
      );
    }
    return NextResponse.json(data);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { threadId } = await context.params;
    const { chat } = await getServices();
    const body = await request.json();
    const thread = await chat.updateThread(threadId, body);
    return NextResponse.json({ thread });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { threadId } = await context.params;
    const { chat } = await getServices();
    await chat.deleteThread(threadId);
    return NextResponse.json({ deleted: true, id: threadId });
  } catch (err) {
    return handleApiError(err);
  }
}

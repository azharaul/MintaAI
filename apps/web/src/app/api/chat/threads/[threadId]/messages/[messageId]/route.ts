import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ threadId: string; messageId: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { threadId, messageId } = await context.params;
    const { chat } = await getServices();
    const body = await request.json();
    const result = await chat.editMessageAndRegenerate(
      threadId,
      messageId,
      body,
    );
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

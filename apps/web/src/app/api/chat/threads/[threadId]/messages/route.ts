import { NextRequest, NextResponse } from 'next/server';
import { handleApiError } from '@/lib/server/http';
import { getServices } from '@/lib/server/services';

export const dynamic = 'force-dynamic';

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
        { code: 'NOT_FOUND', message: `Chat thread "${threadId}" was not found`, statusCode: 404 },
        { status: 404 },
      );
    }
    return NextResponse.json(data);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { threadId } = await context.params;
    const { chat } = await getServices();
    const body = await request.json();
    const result = await chat.sendMessage(threadId, body);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

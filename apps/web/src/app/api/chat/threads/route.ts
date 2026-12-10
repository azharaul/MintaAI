import { NextRequest, NextResponse } from 'next/server';
import { handleApiError } from '@/lib/server/http';
import { getServices } from '@/lib/server/services';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { chat } = await getServices();
    const projectId = new URL(request.url).searchParams.get('projectId') ?? undefined;
    const threads = await chat.listThreads(projectId);
    return NextResponse.json({ threads });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { chat } = await getServices();
    const body = await request.json();
    const thread = await chat.createThread(body);
    return NextResponse.json({ thread }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

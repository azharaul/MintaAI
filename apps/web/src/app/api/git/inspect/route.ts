import { NextRequest, NextResponse } from 'next/server';
import { detectGitRepository } from '@mintaai/core';
import { handleApiError } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { localPath?: string };
    const gitInfo = await detectGitRepository(body.localPath ?? '');
    return NextResponse.json({ gitInfo });
  } catch (err) {
    return handleApiError(err);
  }
}

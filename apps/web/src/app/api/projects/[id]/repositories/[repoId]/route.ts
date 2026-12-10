import { NextRequest, NextResponse } from 'next/server';
import { handleApiError } from '@/lib/server/http';
import { getServices } from '@/lib/server/services';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string; repoId: string }>;
}

export async function PATCH(_request: NextRequest, context: RouteContext) {
  try {
    const { id, repoId } = await context.params;
    const { projects } = await getServices();
    const repository = await projects.setPrimaryRepository(id, repoId);
    return NextResponse.json({ repository });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { id, repoId } = await context.params;
    const { projects } = await getServices();
    await projects.removeRepository(id, repoId);
    return NextResponse.json({ removed: true });
  } catch (err) {
    return handleApiError(err);
  }
}

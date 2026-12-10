import { NextRequest, NextResponse } from 'next/server';
import { handleApiError } from '@/lib/server/http';
import { getServices } from '@/lib/server/services';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { projects } = await getServices();
    const repositories = await projects.listRepositories(id);
    return NextResponse.json({ repositories });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { projects } = await getServices();
    const body = await request.json();
    const result = await projects.associateRepository(id, body);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

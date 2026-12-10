import { NextRequest, NextResponse } from 'next/server';
import { handleApiError } from '@/lib/server/http';
import { getServices } from '@/lib/server/services';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string; specId: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id, specId } = await context.params;
    const { specs } = await getServices();
    const body = await request.json();
    const specification = await specs.updateSpecification(id, specId, body);
    return NextResponse.json({ specification });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { id, specId } = await context.params;
    const { specs } = await getServices();
    await specs.deleteSpecification(id, specId);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { handleApiError } from '@/lib/server/http';
import { getServices } from '@/lib/server/services';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { providers } = await getServices();
    const body = await request.json();
    const provider = await providers.updateProvider(id, body);
    return NextResponse.json({ provider });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { providers } = await getServices();
    await providers.deleteProvider(id);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}

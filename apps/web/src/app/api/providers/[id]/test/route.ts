import { NextRequest, NextResponse } from 'next/server';
import { handleApiError } from '@/lib/server/http';
import { getServices } from '@/lib/server/services';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { providers } = await getServices();
    const result = await providers.testConnection(id);
    return NextResponse.json({ result });
  } catch (err) {
    return handleApiError(err);
  }
}

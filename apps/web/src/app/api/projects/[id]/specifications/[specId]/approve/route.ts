import { NextRequest, NextResponse } from 'next/server';
import { handleApiError } from '@/lib/server/http';
import { getServices } from '@/lib/server/services';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string; specId: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id, specId } = await context.params;
    const { specs } = await getServices();
    const body = (await request.json().catch(() => ({}))) as {
      exportToWorkspace?: boolean;
    };
    const specification = await specs.approveSpecification(id, specId, {
      exportToWorkspace: Boolean(body.exportToWorkspace),
    });
    return NextResponse.json({ specification });
  } catch (err) {
    return handleApiError(err);
  }
}

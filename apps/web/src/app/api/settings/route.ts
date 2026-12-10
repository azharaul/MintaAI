import { NextRequest, NextResponse } from 'next/server';
import { settingScopeSchema } from '@mintaai/shared';
import { handleApiError } from '@/lib/server/http';
import { getServices } from '@/lib/server/services';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { settings } = await getServices();
    const { searchParams } = new URL(request.url);
    const scopeParam = searchParams.get('scope');

    let scope: 'global' | 'ui' | 'workspace' | 'security' | undefined;
    if (scopeParam) {
      const parsed = settingScopeSchema.safeParse(scopeParam);
      if (parsed.success) {
        scope = parsed.data;
      }
    }

    const items = await settings.listSettings(scope);
    return NextResponse.json({ settings: items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { settings } = await getServices();
    const body = await request.json();
    const saved = await settings.upsertSetting(body);
    return NextResponse.json({ setting: saved });
  } catch (err) {
    return handleApiError(err);
  }
}

import { NextResponse } from 'next/server';
import { nowUtc } from '@mintaai/shared';
import { getServices } from '@/lib/server/services';
import { handleApiError } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { db } = await getServices();
    await db.$client.execute('SELECT 1;');
    return NextResponse.json({
      status: 'ok',
      service: 'mintaai-web',
      database: 'connected',
      timestamp: nowUtc(),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

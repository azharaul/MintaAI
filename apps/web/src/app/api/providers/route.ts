import { NextRequest, NextResponse } from 'next/server';
import { handleApiError } from '@/lib/server/http';
import { getServices } from '@/lib/server/services';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { providers } = await getServices();
    const items = await providers.listProviders();
    return NextResponse.json({ providers: items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { providers } = await getServices();
    const body = await request.json();
    const provider = await providers.createProvider(body);
    return NextResponse.json({ provider }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

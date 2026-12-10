import { NextRequest, NextResponse } from 'next/server';
import { specDocTypeSchema } from '@mintaai/shared';
import { handleApiError } from '@/lib/server/http';
import { getServices } from '@/lib/server/services';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { specs } = await getServices();
    const docTypeParam = new URL(request.url).searchParams.get('docType');
    const parsedType = docTypeParam ? specDocTypeSchema.safeParse(docTypeParam) : null;
    const items = await specs.listByProject(
      id,
      parsedType?.success ? parsedType.data : undefined,
    );
    return NextResponse.json({ specifications: items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { specs } = await getServices();
    const body = await request.json();
    const specification = await specs.createSpecification(id, body);
    return NextResponse.json({ specification }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

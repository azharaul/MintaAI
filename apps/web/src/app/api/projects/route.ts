import { NextRequest, NextResponse } from 'next/server';
import { projectStatusSchema } from '@mintaai/shared';
import { handleApiError } from '@/lib/server/http';
import { getServices } from '@/lib/server/services';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { projects } = await getServices();
    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get('status');
    const includeArchivedParam = searchParams.get('includeArchived');
    const includeArchived =
      includeArchivedParam === 'true' || includeArchivedParam === '1';

    let status: 'active' | 'paused' | 'archived' | undefined;
    if (statusParam) {
      const parsed = projectStatusSchema.safeParse(statusParam);
      if (parsed.success) {
        status = parsed.data;
      }
    }

    const items = await projects.listProjectsWithRepositories({
      ...(status ? { status } : {}),
      includeArchived,
    });

    return NextResponse.json({ projects: items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { projects } = await getServices();
    const body = await request.json();
    const created = await projects.createProject(body);
    return NextResponse.json({ project: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

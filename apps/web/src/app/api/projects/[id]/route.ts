import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { projects } = await getServices();
    const project = await projects.getProjectWithRepositories(id);
    if (!project) {
      return NextResponse.json(
        {
          code: "NOT_FOUND",
          message: `Project "${id}" was not found`,
          statusCode: 404,
        },
        { status: 404 },
      );
    }
    return NextResponse.json({ project });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { projects } = await getServices();
    const body = await request.json();
    const updated = await projects.updateProject(id, body);
    return NextResponse.json({ project: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { projects } = await getServices();
    const permanentParam = request.nextUrl.searchParams.get("permanent");
    const isPermanent = permanentParam === "true" || permanentParam === "1";
    if (isPermanent) {
      const deleted = await projects.deleteProjectPermanently(id);
      return NextResponse.json({ deleted: true, project: deleted });
    }
    const archived = await projects.archiveProject(id);
    return NextResponse.json({ project: archived });
  } catch (err) {
    return handleApiError(err);
  }
}

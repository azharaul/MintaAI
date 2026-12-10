import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");
    if (!projectId) {
      return NextResponse.json(
        {
          code: "VALIDATION_ERROR",
          message: "Query parameter projectId is required",
          statusCode: 400,
        },
        { status: 400 },
      );
    }

    const { knowledge } = await getServices();
    const notes = await knowledge.listNotes(projectId);
    return NextResponse.json({ notes });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { knowledge } = await getServices();
    const note = await knowledge.createNoteInVault(body);
    return NextResponse.json({ note }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

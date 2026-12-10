import { NextResponse } from "next/server";
import { memoryCategorySchema } from "@mintaai/shared";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId") ?? undefined;
    const rawCategory = searchParams.get("category") ?? undefined;

    let category: ReturnType<typeof memoryCategorySchema.parse> | undefined;
    if (rawCategory) {
      const parsed = memoryCategorySchema.safeParse(rawCategory);
      if (!parsed.success) {
        return NextResponse.json(
          {
            code: "VALIDATION_ERROR",
            message: `Unsupported memory category "${rawCategory}"`,
            statusCode: 400,
          },
          { status: 400 },
        );
      }
      category = parsed.data;
    }

    const { knowledge } = await getServices();
    const memories = await knowledge.listMemories({ projectId, category });
    return NextResponse.json({ memories });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { knowledge } = await getServices();
    const memory = await knowledge.createMemory(body);
    return NextResponse.json({ memory }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

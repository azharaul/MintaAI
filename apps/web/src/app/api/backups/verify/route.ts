import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      filename?: string;
    };
    const { backups } = await getServices();
    const verification = await backups.verifyBackup(body.filename ?? "");
    return NextResponse.json({ verification });
  } catch (err) {
    return handleApiError(err);
  }
}

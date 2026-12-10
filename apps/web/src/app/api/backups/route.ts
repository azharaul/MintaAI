import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { backups } = await getServices();
    const items = await backups.listBackups();
    return NextResponse.json({ backups: items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST() {
  try {
    const { backups } = await getServices();
    const backup = await backups.createBackup();
    return NextResponse.json({ backup }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

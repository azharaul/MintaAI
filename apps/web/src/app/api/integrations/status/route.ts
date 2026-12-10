import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { workflows } = await getServices();
    const overview = await workflows.getIntegrationsOverview();
    return NextResponse.json({ overview });
  } catch (err) {
    return handleApiError(err);
  }
}

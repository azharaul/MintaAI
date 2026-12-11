import { NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/server/http";
import { getServices, resetServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

const restoreBackupBodySchema = z.object({
  filename: z.string().trim().min(1, "Backup filename is required"),
  confirm: z.literal(true, {
    errorMap: () => ({
      message:
        "Explicit confirmation (confirm: true) is required before restoring a backup",
    }),
  }),
});

export async function POST(request: Request) {
  try {
    const rawBody = await request.json();
    const parsed = restoreBackupBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          code: "VALIDATION_ERROR",
          message:
            parsed.error.issues[0]?.message ??
            "Invalid backup restore request payload",
          statusCode: 400,
          details: { issues: parsed.error.issues },
        },
        { status: 400 },
      );
    }

    const services = await getServices();
    const restored = await services.backups.restoreBackup(parsed.data.filename, {
      beforeSwap: resetServices,
    });

    const freshServices = await getServices();
    await freshServices.activity.record({
      projectId: null,
      actorType: "user",
      action: "backup.restored",
      entityType: "system",
      entityId: restored.restoredFrom,
      summary: `Restored SQLite database from "${restored.restoredFrom}" (safety backup: "${restored.safetyBackup.filename}")`,
      metadataJson: JSON.stringify({
        restoredFrom: restored.restoredFrom,
        safetyBackupFilename: restored.safetyBackup.filename,
        restoredAt: restored.restoredAt,
      }),
    });

    return NextResponse.json({ restored }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

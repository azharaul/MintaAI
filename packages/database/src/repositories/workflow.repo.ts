import { desc, eq } from "drizzle-orm";
import { nowUtc } from "@mintaai/shared";
import type { AppDatabase } from "../client";
import {
  checkpoints,
  workflowRuns,
  type CheckpointRow,
  type CheckpointVerificationStatus,
  type WorkflowRunRow,
  type WorkflowRunStatus,
} from "../schema";

export async function listWorkflowRunsByProject(
  db: AppDatabase,
  projectId: string,
): Promise<WorkflowRunRow[]> {
  return db
    .select()
    .from(workflowRuns)
    .where(eq(workflowRuns.projectId, projectId))
    .orderBy(desc(workflowRuns.updatedAt));
}

export async function getWorkflowRunById(
  db: AppDatabase,
  id: string,
): Promise<WorkflowRunRow | null> {
  const rows = await db
    .select()
    .from(workflowRuns)
    .where(eq(workflowRuns.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function createWorkflowRunRow(
  db: AppDatabase,
  input: {
    id: string;
    projectId: string;
    title: string;
    phase: string;
    status: WorkflowRunStatus;
    currentStep: string | null;
    resumeNotes: string | null;
  },
): Promise<WorkflowRunRow> {
  const now = nowUtc();
  const row: WorkflowRunRow = {
    ...input,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(workflowRuns).values(row);
  return row;
}

export async function updateWorkflowRunRow(
  db: AppDatabase,
  id: string,
  patch: Partial<{
    phase: string;
    status: WorkflowRunStatus;
    currentStep: string | null;
    resumeNotes: string | null;
  }>,
): Promise<WorkflowRunRow | null> {
  await db
    .update(workflowRuns)
    .set({ ...patch, updatedAt: nowUtc() })
    .where(eq(workflowRuns.id, id));
  return getWorkflowRunById(db, id);
}

export async function listCheckpointsByProject(
  db: AppDatabase,
  projectId: string,
): Promise<CheckpointRow[]> {
  return db
    .select()
    .from(checkpoints)
    .where(eq(checkpoints.projectId, projectId))
    .orderBy(desc(checkpoints.createdAt));
}

export async function createCheckpointRow(
  db: AppDatabase,
  input: {
    id: string;
    projectId: string;
    workflowRunId: string | null;
    code: string;
    phase: string;
    branch: string | null;
    commitSha: string | null;
    summary: string;
    verificationStatus: CheckpointVerificationStatus;
  },
): Promise<CheckpointRow> {
  const row: CheckpointRow = {
    ...input,
    createdAt: nowUtc(),
  };
  await db.insert(checkpoints).values(row);
  return row;
}

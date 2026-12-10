import { and, desc, eq } from "drizzle-orm";
import { nowUtc } from "@mintaai/shared";
import type { AppDatabase } from "../client";
import {
  agentSessions,
  skills,
  verificationEvidence,
  type AgentClientType,
  type AgentSessionRow,
  type AgentSessionStatus,
  type EvidenceKind,
  type EvidenceStatus,
  type SkillRow,
  type VerificationEvidenceRow,
} from "../schema";

// --- Agent Sessions ---

export async function listAgentSessions(
  db: AppDatabase,
  options: { projectId?: string; status?: AgentSessionStatus } = {},
): Promise<AgentSessionRow[]> {
  const conditions = [];
  if (options.projectId) {
    conditions.push(eq(agentSessions.projectId, options.projectId));
  }
  if (options.status) {
    conditions.push(eq(agentSessions.status, options.status));
  }
  if (conditions.length === 0) {
    return db
      .select()
      .from(agentSessions)
      .orderBy(desc(agentSessions.lastHeartbeatAt));
  }
  return db
    .select()
    .from(agentSessions)
    .where(and(...conditions))
    .orderBy(desc(agentSessions.lastHeartbeatAt));
}

export async function getAgentSessionById(
  db: AppDatabase,
  id: string,
): Promise<AgentSessionRow | null> {
  const rows = await db
    .select()
    .from(agentSessions)
    .where(eq(agentSessions.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function createAgentSessionRow(
  db: AppDatabase,
  input: {
    id: string;
    projectId: string | null;
    agentName: string;
    role: string;
    clientType: AgentClientType;
    currentTaskId: string | null;
    summary: string | null;
  },
): Promise<AgentSessionRow> {
  const now = nowUtc();
  const row: AgentSessionRow = {
    ...input,
    status: "running",
    startedAt: now,
    lastHeartbeatAt: now,
    endedAt: null,
  };
  await db.insert(agentSessions).values(row);
  return row;
}

export async function updateAgentSessionRow(
  db: AppDatabase,
  id: string,
  patch: Partial<{
    status: AgentSessionStatus;
    currentTaskId: string | null;
    summary: string | null;
    endedAt: string | null;
  }>,
): Promise<AgentSessionRow | null> {
  const now = nowUtc();
  await db
    .update(agentSessions)
    .set({ ...patch, lastHeartbeatAt: now })
    .where(eq(agentSessions.id, id));
  return getAgentSessionById(db, id);
}

// --- Skills ---

export async function listSkillRows(
  db: AppDatabase,
  projectId?: string,
): Promise<SkillRow[]> {
  if (projectId) {
    return db
      .select()
      .from(skills)
      .where(eq(skills.projectId, projectId))
      .orderBy(desc(skills.updatedAt));
  }
  return db.select().from(skills).orderBy(desc(skills.updatedAt));
}

export async function getSkillById(
  db: AppDatabase,
  id: string,
): Promise<SkillRow | null> {
  const rows = await db
    .select()
    .from(skills)
    .where(eq(skills.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function getSkillBySlug(
  db: AppDatabase,
  slug: string,
): Promise<SkillRow | null> {
  const rows = await db
    .select()
    .from(skills)
    .where(eq(skills.slug, slug))
    .limit(1);
  return rows[0] ?? null;
}

export async function createSkillRow(
  db: AppDatabase,
  input: {
    id: string;
    projectId: string | null;
    slug: string;
    name: string;
    description: string;
    instructionsMd: string;
    tagsJson: string;
    isEnabled: boolean;
  },
): Promise<SkillRow> {
  const now = nowUtc();
  const row: SkillRow = {
    ...input,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(skills).values(row);
  return row;
}

export async function deleteSkillRow(
  db: AppDatabase,
  id: string,
): Promise<void> {
  await db.delete(skills).where(eq(skills.id, id));
}

// --- Verification Evidence ---

export async function listEvidenceByProject(
  db: AppDatabase,
  projectId: string,
  taskId?: string,
): Promise<VerificationEvidenceRow[]> {
  const conditions = [eq(verificationEvidence.projectId, projectId)];
  if (taskId) {
    conditions.push(eq(verificationEvidence.taskId, taskId));
  }
  return db
    .select()
    .from(verificationEvidence)
    .where(and(...conditions))
    .orderBy(desc(verificationEvidence.createdAt));
}

export async function createEvidenceRow(
  db: AppDatabase,
  input: {
    id: string;
    projectId: string;
    taskId: string | null;
    kind: EvidenceKind;
    status: EvidenceStatus;
    command: string | null;
    summary: string;
    outputExcerpt: string | null;
    recordedBy: string;
  },
): Promise<VerificationEvidenceRow> {
  const row: VerificationEvidenceRow = {
    ...input,
    createdAt: nowUtc(),
  };
  await db.insert(verificationEvidence).values(row);
  return row;
}

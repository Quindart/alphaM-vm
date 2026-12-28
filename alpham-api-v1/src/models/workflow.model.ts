import type { Db } from './db.ts';

export const DEFAULT_WORKFLOW_ID = 1;

export interface WorkflowRecord {
  id: number;
  name: string;
  enabled: boolean;
  config: string | null;
  appliedRevision: string | null;
  applyError: string | null;
  updatedAt: number;
  feedbackCount: number;
}

const SELECT = `SELECT id, name, enabled, config, applied_revision AS appliedRevision, apply_error AS applyError, updated_at AS updatedAt,
  (SELECT count(*) FROM feedback WHERE coalesce(workflow_id, ${DEFAULT_WORKFLOW_ID}) = workflows.id) AS feedbackCount
  FROM workflows`;

const toRecord = (row: unknown): WorkflowRecord => {
  const record = row as Omit<WorkflowRecord, 'enabled'> & { enabled: number };
  return { ...record, enabled: record.enabled === 1 };
};

export const findWorkflows = (db: Db): WorkflowRecord[] => db.prepare(`${SELECT} ORDER BY id`).all().map(toRecord);

export function findWorkflow(db: Db, id: number): WorkflowRecord | undefined {
  const row = db.prepare(`${SELECT} WHERE id = ?`).get(id);
  return row && toRecord(row);
}

export function insertWorkflow(db: Db, name: string, now: number): number {
  const { lastInsertRowid } = db.prepare('INSERT INTO workflows (name, created_at, updated_at) VALUES (?, ?, ?)').run(name, now, now);
  return Number(lastInsertRowid);
}

export function saveWorkflow(db: Db, { id, name, enabled, config }: Pick<WorkflowRecord, 'id' | 'name' | 'enabled' | 'config'>, now: number): void {
  db.prepare('UPDATE workflows SET name = ?, enabled = ?, config = ?, updated_at = ? WHERE id = ?').run(name, enabled ? 1 : 0, config, now, id);
}

export function saveApplied(db: Db, id: number, revision: string, error: string | null): void {
  db.prepare('UPDATE workflows SET applied_revision = ?, apply_error = ? WHERE id = ?').run(revision, error, id);
}

export function hasFeedback(db: Db, id: number, userId: number): boolean {
  return (
    db.prepare('SELECT 1 FROM feedback WHERE user_id = ? AND coalesce(workflow_id, ?) = ? LIMIT 1').get(userId, DEFAULT_WORKFLOW_ID, id) !==
    undefined
  );
}

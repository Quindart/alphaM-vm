import type { Schemas } from '../api.ts';
import type { Db } from './db.ts';
import { DEFAULT_WORKFLOW_ID } from './workflow.model.ts';

export interface FeedbackInput {
  userId: number;
  message: string;
  page: string;
  appVersion: string;
  workflowId?: number;
}

export interface FeedbackRecord {
  id: number;
  message: string;
  page: string;
  appVersion: string;
  status: Schemas['Feedback']['status'];
  createdAt: number;
}

export function insertFeedback(db: Db, input: FeedbackInput, now: number): number {
  const { lastInsertRowid } = db
    .prepare('INSERT INTO feedback (user_id, message, page, app_version, workflow_id, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(input.userId, input.message, input.page, input.appVersion, input.workflowId ?? DEFAULT_WORKFLOW_ID, now);
  return Number(lastInsertRowid);
}

export function findFeedback(db: Db, id: number): FeedbackRecord | undefined {
  return db
    .prepare('SELECT id, message, page, app_version AS appVersion, status, created_at AS createdAt FROM feedback WHERE id = ?')
    .get(id) as unknown as FeedbackRecord | undefined;
}

export function markFeedbackDone(db: Db, id: number): boolean {
  return db.prepare("UPDATE feedback SET status = 'done', closed_at = NULL, close_reason = NULL WHERE id = ? AND status <> 'done'").run(id).changes > 0;
}

export function closeFeedback(db: Db, id: number, reason: string, now: number): void {
  db.prepare('UPDATE feedback SET closed_at = ?, close_reason = ? WHERE id = ?').run(now, reason, id);
}

export function reopenFeedback(db: Db, id: number): void {
  db.prepare('UPDATE feedback SET closed_at = NULL, close_reason = NULL WHERE id = ?').run(id);
}

export function countFeedback(db: Db): number {
  return (db.prepare('SELECT count(*) AS total FROM feedback').get() as { total: number }).total;
}

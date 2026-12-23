import type { Schemas } from '../api.ts';
import type { Db } from './db.ts';

export interface FeedbackInput {
  userId: number;
  message: string;
  page: string;
  appVersion: string;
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
    .prepare('INSERT INTO feedback (user_id, message, page, app_version, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(input.userId, input.message, input.page, input.appVersion, now);
  return Number(lastInsertRowid);
}

export function findFeedback(db: Db, id: number): FeedbackRecord | undefined {
  return db
    .prepare('SELECT id, message, page, app_version AS appVersion, status, created_at AS createdAt FROM feedback WHERE id = ?')
    .get(id) as unknown as FeedbackRecord | undefined;
}

export function markFeedbackDone(db: Db, id: number): boolean {
  return db.prepare("UPDATE feedback SET status = 'done' WHERE id = ? AND status <> 'done'").run(id).changes > 0;
}

export function countFeedback(db: Db): number {
  return (db.prepare('SELECT count(*) AS total FROM feedback').get() as { total: number }).total;
}

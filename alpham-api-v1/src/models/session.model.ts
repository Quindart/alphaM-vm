import type { Db } from './db.ts';
import type { User } from './user.model.ts';

export interface SessionRecord {
  createdAt: number;
  expiresAt: number;
  user: User;
}

export function insertSession(db: Db, tokenHash: string, userId: number, now: number, expiresAt: number): void {
  db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(
    tokenHash,
    userId,
    now,
    expiresAt,
  );
}

export function findSession(db: Db, tokenHash: string, now: number): SessionRecord | undefined {
  const row = db
    .prepare(
      `SELECT s.created_at AS createdAt, s.expires_at AS expiresAt, u.id, u.email, u.name
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ? AND u.blocked_at IS NULL`,
    )
    .get(tokenHash, now) as unknown as (User & { createdAt: number; expiresAt: number }) | undefined;
  if (!row) return undefined;
  const { createdAt, expiresAt, id, email, name } = row;
  return { createdAt, expiresAt, user: { id, email, name } };
}

export function extendSession(db: Db, tokenHash: string, expiresAt: number): void {
  db.prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?').run(expiresAt, tokenHash);
}

export function deleteSession(db: Db, tokenHash: string): void {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function deleteSessionsOfUser(db: Db, userId: number): void {
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
}

export function deleteExpiredSessions(db: Db, now: number): void {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
}

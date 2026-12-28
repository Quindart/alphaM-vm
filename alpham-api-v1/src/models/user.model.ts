import type { Schemas } from '../api.ts';
import type { Db } from './db.ts';

export type User = Omit<Schemas['User'], 'isAdmin'>;

export interface Identity {
  sub: string;
  email: string;
  name: string;
}

export interface AccountRecord extends User {
  blockedAt: number | null;
  lastLoginAt: number;
  feedbackCount: number;
}

const SELECT_ACCOUNT = `SELECT u.id, u.email, u.name, u.blocked_at AS blockedAt, u.last_login_at AS lastLoginAt,
  (SELECT count(*) FROM feedback f WHERE f.user_id = u.id) AS feedbackCount
  FROM users u`;

export function listAccounts(db: Db): AccountRecord[] {
  return db.prepare(`${SELECT_ACCOUNT} ORDER BY u.last_login_at DESC, u.id DESC`).all() as unknown as AccountRecord[];
}

export function findAccount(db: Db, id: number): AccountRecord | undefined {
  return db.prepare(`${SELECT_ACCOUNT} WHERE u.id = ?`).get(id) as unknown as AccountRecord | undefined;
}

export function blockUser(db: Db, id: number, now: number): void {
  db.prepare('UPDATE users SET blocked_at = coalesce(blocked_at, ?) WHERE id = ?').run(now, id);
}

export function unblockUser(db: Db, id: number): void {
  db.prepare('UPDATE users SET blocked_at = NULL WHERE id = ?').run(id);
}

export function upsertUser(db: Db, { sub, email, name }: Identity, now: number): User | undefined {
  const row = db
    .prepare(
      `INSERT INTO users (google_sub, email, name, created_at, last_login_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (google_sub) DO UPDATE
         SET email = excluded.email, name = excluded.name, last_login_at = excluded.last_login_at
         WHERE users.blocked_at IS NULL
       RETURNING id, email, name`,
    )
    .get(sub, email, name, now, now) as unknown as User | undefined;
  return row && { ...row };
}

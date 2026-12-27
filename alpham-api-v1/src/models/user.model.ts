import type { Schemas } from '../api.ts';
import type { Db } from './db.ts';

export type User = Omit<Schemas['User'], 'isAdmin'>;

export interface Identity {
  sub: string;
  email: string;
  name: string;
}

export function upsertUser(db: Db, { sub, email, name }: Identity, now: number): User {
  const row = db
    .prepare(
      `INSERT INTO users (google_sub, email, name, created_at, last_login_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (google_sub) DO UPDATE
         SET email = excluded.email, name = excluded.name, last_login_at = excluded.last_login_at
       RETURNING id, email, name`,
    )
    .get(sub, email, name, now, now) as unknown as User;
  return { ...row };
}

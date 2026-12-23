import type { Db } from './db.ts';

export function insertOAuthState(db: Db, state: string, verifier: string, expiresAt: number): void {
  db.prepare('INSERT INTO oauth_states (state, verifier, expires_at) VALUES (?, ?, ?)').run(state, verifier, expiresAt);
}

export function takeOAuthState(db: Db, state: string, now: number): string | undefined {
  const row = db.prepare('DELETE FROM oauth_states WHERE state = ? RETURNING verifier, expires_at AS expiresAt').get(state) as
    | { verifier: string; expiresAt: number }
    | undefined;
  return row && row.expiresAt > now ? row.verifier : undefined;
}

export function deleteExpiredOAuthStates(db: Db, now: number): void {
  db.prepare('DELETE FROM oauth_states WHERE expires_at <= ?').run(now);
}

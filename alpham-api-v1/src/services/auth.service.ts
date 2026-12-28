import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { Schemas } from '../api.ts';
import { EmailNotVerifiedError, type Google } from '../integrations/google.ts';
import type { Db } from '../models/db.ts';
import { deleteExpiredOAuthStates, insertOAuthState, takeOAuthState } from '../models/oauth-state.model.ts';
import {
  deleteExpiredSessions,
  deleteSession,
  deleteSessionsOfUser,
  extendSession,
  findSession,
  insertSession,
} from '../models/session.model.ts';
import { upsertUser, type Identity, type User } from '../models/user.model.ts';

const DAY_MS = 24 * 60 * 60_000;
const SESSION_IDLE_MS = 30 * DAY_MS;
const EXTEND_STEP_MS = 60 * 60_000;
export const SESSION_MAX_MS = 90 * DAY_MS;
export const OAUTH_STATE_MS = 10 * 60_000;

export class LoginError extends Error {
  readonly code: Schemas['LoginError'];
  constructor(code: Schemas['LoginError'], cause?: unknown) {
    super(code, { cause });
    this.code = code;
  }
}

export interface AuthService {
  begin(): Promise<{ state: string; url: string }>;
  finish(input: { code: string; state: string; boundState: string }): Promise<string>;
  authenticate(token: string): User | undefined;
  logout(token: string): void;
  logoutAll(userId: number): void;
}

const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const randomToken = () => randomBytes(32).toString('base64url');
const sameValue = (a: string, b: string) => timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));

export function createAuthService(db: Db, google: Google, now: () => number): AuthService {
  async function identify(code: string, verifier: string): Promise<Identity> {
    try {
      return await google.exchange(code, verifier);
    } catch (error) {
      throw new LoginError(error instanceof EmailNotVerifiedError ? 'email_not_verified' : 'failed', error);
    }
  }

  return {
    async begin() {
      const state = randomToken();
      const verifier = randomToken();
      const url = await google.authorizationUrl(state, verifier).catch((error) => {
        throw new LoginError('failed', error);
      });
      deleteExpiredOAuthStates(db, now());
      insertOAuthState(db, state, verifier, now() + OAUTH_STATE_MS);
      return { state, url };
    },

    async finish({ code, state, boundState }) {
      if (!code || !state || !boundState || !sameValue(state, boundState)) throw new LoginError('invalid_state');
      const verifier = takeOAuthState(db, state, now());
      if (!verifier) throw new LoginError('invalid_state');
      const user = upsertUser(db, await identify(code, verifier), now());
      if (!user) throw new LoginError('blocked');
      const token = randomToken();
      deleteExpiredSessions(db, now());
      insertSession(db, hash(token), user.id, now(), now() + SESSION_IDLE_MS);
      return token;
    },

    authenticate(token) {
      if (!token) return undefined;
      const session = findSession(db, hash(token), now());
      if (!session) return undefined;
      const expiresAt = Math.min(now() + SESSION_IDLE_MS, session.createdAt + SESSION_MAX_MS);
      if (expiresAt - session.expiresAt >= EXTEND_STEP_MS) extendSession(db, hash(token), expiresAt);
      return session.user;
    },

    logout: (token) => deleteSession(db, hash(token)),
    logoutAll: (userId) => deleteSessionsOfUser(db, userId),
  };
}

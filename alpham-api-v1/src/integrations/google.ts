import { createHash } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

export class EmailNotVerifiedError extends Error {}

export interface GoogleAccount {
  sub: string;
  email: string;
  name: string;
}

export interface Google {
  authorizationUrl(state: string, verifier: string): Promise<string>;
  exchange(code: string, verifier: string): Promise<GoogleAccount>;
}

interface GoogleOptions {
  issuerUrl: string;
  clientId: string;
  clientSecret: string;
  redirectUrl: string;
}

interface Provider {
  issuer: string;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  keys: JWTVerifyGetKey;
}

const TIMEOUT_MS = 10_000;

async function discover(issuerUrl: string): Promise<Provider> {
  const response = await fetch(`${issuerUrl}/.well-known/openid-configuration`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Google discovery HTTP ${response.status}`);
  const body = (await response.json()) as Record<string, string>;
  if (body.issuer !== issuerUrl) throw new Error('Google discovery sai issuer');
  return {
    issuer: body.issuer,
    authorizationEndpoint: body.authorization_endpoint!,
    tokenEndpoint: body.token_endpoint!,
    keys: createRemoteJWKSet(new URL(body.jwks_uri!), { timeoutDuration: TIMEOUT_MS }),
  };
}

export function createGoogle({ issuerUrl, clientId, clientSecret, redirectUrl }: GoogleOptions): Google {
  let cached: Promise<Provider> | undefined;
  const provider = () => {
    cached ??= discover(issuerUrl).catch((error) => {
      cached = undefined;
      throw error;
    });
    return cached;
  };

  return {
    async authorizationUrl(state, verifier) {
      const url = new URL((await provider()).authorizationEndpoint);
      url.search = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUrl,
        response_type: 'code',
        scope: 'openid email profile',
        state,
        code_challenge: createHash('sha256').update(verifier).digest('base64url'),
        code_challenge_method: 'S256',
      }).toString();
      return url.href;
    },

    async exchange(code, verifier) {
      const { issuer, tokenEndpoint, keys } = await provider();
      const response = await fetch(tokenEndpoint, {
        method: 'POST',
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          code_verifier: verifier,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUrl,
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`Google token HTTP ${response.status}`);
      const { id_token: idToken } = (await response.json()) as { id_token?: string };
      const { payload } = await jwtVerify(idToken ?? '', keys, { issuer, audience: clientId, algorithms: ['RS256'] });
      const { sub, email, name } = payload;
      if (typeof sub !== 'string' || typeof email !== 'string') throw new Error('ID token thiếu sub hoặc email');
      if (payload.email_verified !== true) throw new EmailNotVerifiedError('Email chưa xác minh');
      return { sub, email: email.toLowerCase(), name: typeof name === 'string' ? name : email };
    },
  };
}

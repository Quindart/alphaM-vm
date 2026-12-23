import { createHash, randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';

const PEOPLE: Record<string, { name: string; verified: boolean }> = {
  an: { name: 'An', verified: true },
  binh: { name: 'Bình', verified: true },
  'chua-xac-minh': { name: 'Chưa xác minh', verified: false },
};

interface Options {
  clientId: string;
  clientSecret: string;
  redirectUrl: string;
}

export async function createFakeGoogle(options: Options): Promise<Server> {
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const jwk = { ...(await exportJWK(publicKey)), kid: 'fake', alg: 'RS256', use: 'sig' };
  const grants = new Map<string, { person: string; challenge: string }>();

  return createServer(async (req, res) => {
    const issuer = `http://${req.headers.host}`;
    const url = new URL(req.url ?? '/', issuer);
    const json = (status: number, body: unknown) => {
      res.writeHead(status, { 'content-type': 'application/json', connection: 'close' });
      res.end(JSON.stringify(body));
    };

    if (url.pathname === '/.well-known/openid-configuration') {
      return json(200, {
        issuer,
        authorization_endpoint: `${issuer}/authorize`,
        token_endpoint: `${issuer}/token`,
        jwks_uri: `${issuer}/jwks`,
      });
    }
    if (url.pathname === '/jwks') return json(200, { keys: [jwk] });

    if (url.pathname === '/authorize') {
      const query = url.searchParams;
      const valid =
        query.get('client_id') === options.clientId &&
        query.get('redirect_uri') === options.redirectUrl &&
        query.get('response_type') === 'code' &&
        query.get('code_challenge_method') === 'S256';
      if (!valid) return json(400, { error: 'invalid_request' });
      const person = query.get('login_as');
      if (!person || !PEOPLE[person]) {
        const links = Object.keys(PEOPLE).map((key) => {
          const target = new URL(url);
          target.searchParams.set('login_as', key);
          return `<li><a href="${target.pathname}${target.search.replaceAll('&', '&amp;')}">${key}@example.com</a></li>`;
        });
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(`<!doctype html><title>Google giả</title><h1>Google giả</h1><ul>${links.join('')}</ul>`);
        return;
      }
      const code = randomUUID();
      grants.set(code, { person, challenge: query.get('code_challenge') ?? '' });
      const back = new URL(options.redirectUrl);
      back.searchParams.set('code', code);
      back.searchParams.set('state', query.get('state') ?? '');
      res.writeHead(302, { location: back.href, connection: 'close' });
      res.end();
      return;
    }

    if (url.pathname === '/token' && req.method === 'POST') {
      let raw = '';
      for await (const chunk of req) raw += chunk;
      const form = new URLSearchParams(raw);
      const grant = grants.get(form.get('code') ?? '');
      grants.delete(form.get('code') ?? '');
      const challenge = createHash('sha256').update(form.get('code_verifier') ?? '').digest('base64url');
      const valid =
        grant?.challenge === challenge &&
        form.get('client_id') === options.clientId &&
        form.get('client_secret') === options.clientSecret &&
        form.get('redirect_uri') === options.redirectUrl;
      if (!valid) return json(400, { error: 'invalid_grant' });
      const person = PEOPLE[grant.person]!;
      const idToken = await new SignJWT({
        email: `${grant.person}@Example.com`,
        email_verified: person.verified,
        name: person.name,
      })
        .setProtectedHeader({ alg: 'RS256', kid: 'fake' })
        .setIssuer(issuer)
        .setAudience(options.clientId)
        .setSubject(`sub-${grant.person}`)
        .setIssuedAt()
        .setExpirationTime('5m')
        .sign(privateKey);
      return json(200, { id_token: idToken, access_token: 'fake', token_type: 'Bearer' });
    }
    json(404, { error: 'not_found' });
  });
}

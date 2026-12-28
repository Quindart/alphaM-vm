import type { AddressInfo, Server } from 'node:net';
import type { TestContext } from 'node:test';
import { createFakeGoogle } from '../scripts/fake-google.ts';
import { createFakeServices } from '../scripts/fake-slack.ts';
import { createApp } from '../src/app.ts';
import { createChecker } from '../src/integrations/checker.ts';
import { createGoogle } from '../src/integrations/google.ts';
import { openDb } from '../src/models/db.ts';
import { createWorkflowConfigService } from '../src/services/workflow-config.service.ts';
import { assertMatchesSpec } from './spec.ts';

export const ORIGIN = 'http://localhost:5173';
export const KEY = 'ab'.repeat(32);
const CLIENT = { clientId: 'client', clientSecret: 'client-secret' };

async function listen(t: TestContext, server: Server): Promise<string> {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

export interface CallOptions {
  body?: unknown;
  token?: string;
  cookie?: string;
  origin?: string | null;
}

export async function start(t: TestContext, options: { encryptionKey?: string | null; adminEmails?: string[]; webRoot?: string } = {}) {
  const clock = { now: 0 };
  const redirectUrl = `${ORIGIN}/api/v1/auth/google/callback`;
  const issuerUrl = await listen(t, await createFakeGoogle({ ...CLIENT, redirectUrl }));
  const slack = createFakeServices();
  const services = await listen(t, slack.server);
  const db = openDb(':memory:');
  const app = createApp({
    db,
    google: createGoogle({ ...CLIENT, issuerUrl, redirectUrl }),
    publicBaseUrl: ORIGIN,
    hermesToken: 'hermes',
    deployerToken: 'deployer',
    adminEmails: options.adminEmails ?? ['an@example.com'],
    workflows: createWorkflowConfigService({
      db,
      encryptionKey: options.encryptionKey === undefined ? KEY : options.encryptionKey,
      slackDefaults: { token: 'xoxb-env', channel: 'C0ENV' },
      checker: createChecker({ slackApiUrl: `${services}/api`, aiApiUrl: services }),
      now: () => clock.now,
    }),
    release: { version: 'v2', feedbackIds: [1] },
    now: () => clock.now,
    webRoot: options.webRoot,
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  const call = async (method: string, path: string, { body, token, cookie, origin = ORIGIN }: CallOptions = {}) => {
    const response = await fetch(base + path, {
      method,
      redirect: 'manual',
      headers: {
        connection: 'close',
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(cookie ? { cookie } : {}),
        ...(origin && method !== 'GET' ? { origin } : {}),
      },
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
    });
    await assertMatchesSpec(method, path.split('?')[0]!, response.clone());
    return response;
  };

  const cookieOf = (response: Response, name: string): string => {
    const header = response.headers.getSetCookie().find((value) => value.startsWith(`${name}=`));
    return header?.split(';')[0] ?? '';
  };

  const beginLogin = async (person: string) => {
    const response = await call('GET', '/api/v1/auth/google/login');
    const stateCookie = cookieOf(response, 'alpham_vm_oauth');
    const google = await fetch(`${response.headers.get('location')}&login_as=${person}`, { redirect: 'manual' });
    const { pathname, search } = new URL(google.headers.get('location')!);
    return { stateCookie, callback: pathname + search };
  };

  const login = async (person = 'an') => {
    const { stateCookie, callback } = await beginLogin(person);
    const response = await call('GET', callback, { cookie: stateCookie });
    return cookieOf(response, 'alpham_vm_sid');
  };

  return { app, base, slack, db, clock, call, cookieOf, beginLogin, login };
}

export const dataOf = async (response: Response): Promise<unknown> => ((await response.json()) as { data: unknown }).data;

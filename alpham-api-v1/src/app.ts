import { fileURLToPath } from 'node:url';
import express, { type Express } from 'express';
import type { Checker } from './integrations/checker.ts';
import type { Google } from './integrations/google.ts';
import type { SlackTarget } from './integrations/slack.ts';
import { errorHandler } from './middlewares/error-handler.ts';
import type { Db } from './models/db.ts';
import type { Release } from './release.ts';
import { createRoutes } from './routes/routes.ts';

export interface AppOptions {
  db: Db;
  google: Google;
  publicBaseUrl: string;
  hermesToken: string;
  deployerToken: string;
  adminEmails: string[];
  encryptionKey: string | null;
  slackDefaults: SlackTarget;
  checker: Checker;
  release: Release;
  now?: () => number;
}

export function createApp(options: AppOptions): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.static(fileURLToPath(new URL('../../alpham-web-v1/dist', import.meta.url))));
  app.use(express.json({ limit: '16kb' }));
  app.use(createRoutes(options));
  app.use(errorHandler);
  return app;
}

import { fileURLToPath } from 'node:url';
import express, { type Express } from 'express';
import type { Google } from './integrations/google.ts';
import { errorHandler } from './middlewares/error-handler.ts';
import type { Db } from './models/db.ts';
import type { Release } from './release.ts';
import { createRoutes } from './routes/routes.ts';
import { createAuthService } from './services/auth.service.ts';
import { createFeedbackService } from './services/feedback.service.ts';
import { createUserService } from './services/user.service.ts';
import type { WorkflowConfigService } from './services/workflow-config.service.ts';
import { createWorkflowService } from './services/workflow.service.ts';

export interface AppOptions {
  db: Db;
  google: Google;
  publicBaseUrl: string;
  hermesToken: string;
  deployerToken: string;
  adminEmails: string[];
  workflows: WorkflowConfigService;
  release: Release;
  now?: () => number;
}

export function createApp({ db, google, adminEmails, workflows, release, now = Date.now, ...options }: AppOptions): Express {
  const { publicBaseUrl, hermesToken, deployerToken } = options;
  const app = express();
  app.disable('x-powered-by');
  app.use(express.static(fileURLToPath(new URL('../../alpham-web-v1/dist', import.meta.url))));
  app.use(express.json({ limit: '16kb' }));
  const isAdmin = (email: string) => adminEmails.includes(email);
  app.use(
    createRoutes({
      auth: createAuthService(db, google, now),
      configs: workflows,
      workflow: createWorkflowService(db, workflows, now),
      feedback: createFeedbackService({ db, workflows, release, now }),
      users: createUserService(db, isAdmin, now),
      isAdmin,
      publicBaseUrl,
      hermesToken,
      deployerToken,
    }),
  );
  app.use(errorHandler);
  return app;
}

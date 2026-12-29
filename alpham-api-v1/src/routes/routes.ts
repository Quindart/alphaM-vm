import { Router } from 'express';
import { createAuthController } from '../controllers/auth.controller.ts';
import { createFeedbackController } from '../controllers/feedback.controller.ts';
import { createInternalController } from '../controllers/internal.controller.ts';
import { createUserController } from '../controllers/user.controller.ts';
import { createWorkflowController } from '../controllers/workflow.controller.ts';
import { feedbackLimit } from '../middlewares/feedback-limit.ts';
import { requireAdmin } from '../middlewares/require-admin.ts';
import { requireOrigin } from '../middlewares/require-origin.ts';
import { requireSession } from '../middlewares/require-session.ts';
import { requireToken } from '../middlewares/require-token.ts';
import type { AuthService } from '../services/auth.service.ts';
import type { FeedbackService } from '../services/feedback.service.ts';
import type { UserService } from '../services/user.service.ts';
import type { WorkflowConfigService } from '../services/workflow-config.service.ts';
import type { WorkflowService } from '../services/workflow.service.ts';

export interface RouteOptions {
  auth: AuthService;
  configs: WorkflowConfigService;
  workflow: WorkflowService;
  feedback: FeedbackService;
  users: UserService;
  isAdmin: (email: string) => boolean;
  publicBaseUrl: string;
  hermesToken: string;
  deployerToken: string;
}

export function createRoutes({ configs, isAdmin, publicBaseUrl, hermesToken, deployerToken, ...services }: RouteOptions): Router {
  const auth = createAuthController(services.auth, publicBaseUrl, isAdmin);
  const workflow = createWorkflowController(services.workflow, configs, isAdmin);
  const feedback = createFeedbackController(services.feedback);
  const internal = createInternalController(services.feedback);
  const users = createUserController(services.users);
  const admin = requireAdmin(isAdmin);
  const signedIn = [requireSession(services.auth), requireOrigin(publicBaseUrl)];

  const router = Router();
  router.get('/health', internal.health);

  router.get('/api/v1/auth/google/login', auth.login);
  router.get('/api/v1/auth/google/callback', auth.callback);
  router.get('/api/v1/session', signedIn, auth.show);
  router.delete('/api/v1/session', signedIn, auth.logout);
  router.delete('/api/v1/sessions', signedIn, auth.logoutAll);

  router.get('/api/v1/workflows', signedIn, workflow.list);
  router.post('/api/v1/workflows', signedIn, admin, workflow.create);
  router.get('/api/v1/workflows/:id', signedIn, admin, workflow.detail);
  router.patch('/api/v1/workflows/:id', signedIn, admin, workflow.update);
  router.get('/api/v1/workflows/:id/roadmap', signedIn, workflow.roadmap);
  router.get('/api/v1/workflows/:id/phases/:phase/settings', signedIn, admin, workflow.settings);

  router.get('/api/v1/feedback', signedIn, admin, feedback.list);
  router.post('/api/v1/feedback', signedIn, feedbackLimit(), feedback.send);
  router.patch('/api/v1/feedback/:feedbackId', signedIn, admin, feedback.update);

  router.get('/api/v1/users', signedIn, admin, users.list);
  router.patch('/api/v1/users/:id', signedIn, admin, users.update);

  router.get('/internal/feedback/:id', requireToken(hermesToken), internal.feedback);
  router.post('/internal/feedback/:id/fixes', requireToken(hermesToken), internal.fix);
  router.get('/internal/workflow-configs', requireToken(deployerToken), workflow.configs);
  router.post('/internal/workflow-snapshots', requireToken(deployerToken), workflow.receive);
  router.post('/internal/releases', requireToken(deployerToken), internal.release);
  return router;
}

import { Router } from 'express';
import type { AppOptions } from '../app.ts';
import { createAuthController } from '../controllers/auth.controller.ts';
import { createFeedbackController } from '../controllers/feedback.controller.ts';
import { createInternalController } from '../controllers/internal.controller.ts';
import { createWorkflowController } from '../controllers/workflow.controller.ts';
import { feedbackLimit } from '../middlewares/feedback-limit.ts';
import { requireAdmin } from '../middlewares/require-admin.ts';
import { requireOrigin } from '../middlewares/require-origin.ts';
import { requireSession } from '../middlewares/require-session.ts';
import { requireToken } from '../middlewares/require-token.ts';
import { createAuthService } from '../services/auth.service.ts';
import { createWorkflowService } from '../services/workflow.service.ts';

export function createRoutes(options: AppOptions): Router {
  const { db, google, publicBaseUrl, hermesToken, deployerToken, adminEmails, release, now = Date.now } = options;
  const isAdmin = (email: string) => adminEmails.includes(email);
  const authService = createAuthService(db, google, now);
  const auth = createAuthController(authService, publicBaseUrl, isAdmin);
  const workflow = createWorkflowController(createWorkflowService(db, now), isAdmin);
  const feedback = createFeedbackController(db, release.version, now);
  const internal = createInternalController(db, release, now);
  const signedIn = [requireSession(authService), requireOrigin(publicBaseUrl)];

  const router = Router();
  router.get('/health', internal.health);

  router.get('/api/v1/auth/google/login', auth.login);
  router.get('/api/v1/auth/google/callback', auth.callback);
  router.get('/api/v1/session', signedIn, auth.show);
  router.delete('/api/v1/session', signedIn, auth.logout);
  router.delete('/api/v1/sessions', signedIn, auth.logoutAll);

  router.get('/api/v1/workflow', signedIn, workflow.show);
  router.get('/api/v1/workflow-phases/:phase/settings', signedIn, requireAdmin(isAdmin), workflow.settings);

  router.post('/api/v1/feedback', signedIn, feedbackLimit(), feedback.send);

  router.get('/internal/feedback/:id', requireToken(hermesToken), internal.feedback);
  router.post('/internal/feedback/:id/fixes', requireToken(hermesToken), internal.fix);
  router.post('/internal/workflow-snapshots', requireToken(deployerToken), workflow.receive);
  router.post('/internal/releases', requireToken(deployerToken), internal.release);
  return router;
}

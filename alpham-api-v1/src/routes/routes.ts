import { Router } from 'express';
import type { AppOptions } from '../app.ts';
import { createAuthController } from '../controllers/auth.controller.ts';
import { createFeedbackController } from '../controllers/feedback.controller.ts';
import { createInternalController } from '../controllers/internal.controller.ts';
import { createTodoController } from '../controllers/todo.controller.ts';
import { feedbackLimit } from '../middlewares/feedback-limit.ts';
import { requireOrigin } from '../middlewares/require-origin.ts';
import { requireSession } from '../middlewares/require-session.ts';
import { requireToken } from '../middlewares/require-token.ts';
import { createAuthService } from '../services/auth.service.ts';
import { createTodoService } from '../services/todo.service.ts';

export function createRoutes({ db, google, publicBaseUrl, hermesToken, deployerToken, release, now = Date.now }: AppOptions): Router {
  const authService = createAuthService(db, google, now);
  const auth = createAuthController(authService, publicBaseUrl);
  const todo = createTodoController(createTodoService(db, now));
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

  router.get('/api/v1/todos', signedIn, todo.list);
  router.post('/api/v1/todos', signedIn, todo.add);
  router.patch('/api/v1/todos/:id', signedIn, todo.update);
  router.delete('/api/v1/todos/:id', signedIn, todo.remove);

  router.post('/api/v1/feedback', signedIn, feedbackLimit(), feedback.send);

  router.get('/internal/feedback/:id', requireToken(hermesToken), internal.feedback);
  router.post('/internal/releases', requireToken(deployerToken), internal.release);
  return router;
}

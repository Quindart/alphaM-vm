import type { Request } from 'express';
import type { Reply } from '../api.ts';
import type { FeedbackService } from '../services/feedback.service.ts';
import { ok } from '../views/envelope.ts';

export function createFeedbackController(feedback: FeedbackService) {
  return {
    send(req: Request, res: Reply<'sendFeedback'>) {
      res.status(201).json(ok({ id: feedback.send(res.locals.user.id, req.body) }));
    },
  };
}

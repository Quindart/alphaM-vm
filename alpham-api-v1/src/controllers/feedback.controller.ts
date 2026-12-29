import type { Request } from 'express';
import type { Reply } from '../api.ts';
import { invalidRequest } from '../errors.ts';
import type { FeedbackService } from '../services/feedback.service.ts';
import { ok } from '../views/envelope.ts';
import { parseId } from './input.ts';
import { noStore } from './no-store.ts';

const MAX_REASON_LENGTH = 300;

const parseFeedbackId = (value: unknown): number => parseId(typeof value === 'string' ? /^FB-(.+)$/.exec(value)?.[1] : undefined);

function parseCloseReason(body: unknown): string | null {
  const value = (body as { closeReason?: unknown } | null | undefined)?.closeReason;
  if (value === null) return null;
  const reason = typeof value === 'string' ? value.trim() : '';
  if (reason.length < 1 || reason.length > MAX_REASON_LENGTH) throw invalidRequest(`Lý do phải có từ 1 đến ${MAX_REASON_LENGTH} ký tự`);
  return reason;
}

export function createFeedbackController(feedback: FeedbackService) {
  return {
    list(_req: Request, res: Reply<'listFeedback'>) {
      noStore(res).json(ok(feedback.list()));
    },

    update(req: Request, res: Reply<'updateFeedback'>) {
      const id = parseFeedbackId(req.params.feedbackId);
      noStore(res).json(ok(feedback.setClosure(id, parseCloseReason(req.body))));
    },

    send(req: Request, res: Reply<'sendFeedback'>) {
      res.status(201).json(ok({ id: feedback.send(res.locals.user.id, req.body) }));
    },
  };
}

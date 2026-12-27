import type { Request } from 'express';
import type { Reply } from '../api.ts';
import { invalidRequest } from '../errors.ts';
import type { FeedbackService } from '../services/feedback.service.ts';
import { parseId } from './input.ts';

export function createInternalController(feedback: FeedbackService) {
  return {
    health(_req: Request, res: Reply<'getHealth'>) {
      res.json(feedback.checkHealth());
    },

    feedback(req: Request, res: Reply<'getFeedback'>) {
      res.json(feedback.read(parseId(req.params.id)));
    },

    fix(req: Request, res: Reply<'reportFixStarted'>) {
      feedback.startFix(parseId(req.params.id));
      res.status(204).end();
    },

    release(req: Request, res: Reply<'reportRelease'>) {
      const { status, version } = (req.body ?? {}) as Record<string, unknown>;
      if (status === 'success') {
        res.json({ completed: feedback.completeRelease() });
      } else if (status === 'failed' && typeof version === 'string' && version.length > 0 && version.length <= 200) {
        // Lúc này deployer đã quay lại image cũ, nên app đang trả lời là bản cũ.
        feedback.reportFailedDeploy(version);
        res.json({ completed: [] });
      } else {
        throw invalidRequest('status phải là success, hoặc failed kèm version');
      }
    },
  };
}

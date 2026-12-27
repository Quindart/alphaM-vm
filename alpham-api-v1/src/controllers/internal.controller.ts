import type { Request } from 'express';
import type { Reply } from '../api.ts';
import { invalidRequest, notFound } from '../errors.ts';
import type { Db } from '../models/db.ts';
import { countFeedback } from '../models/feedback.model.ts';
import type { Release } from '../release.ts';
import { completeFeedback, getFeedback, reportFailedDeploy } from '../services/feedback.service.ts';
import { startFix } from '../services/progress.service.ts';
import { parseId } from './input.ts';

export function createInternalController(db: Db, release: Release, now: () => number) {
  return {
    health(_req: Request, res: Reply<'getHealth'>) {
      countFeedback(db);
      res.json({ status: 'ok', version: release.version });
    },

    feedback(req: Request, res: Reply<'getFeedback'>) {
      const feedback = getFeedback(db, parseId(req.params.id));
      if (!feedback) throw notFound();
      res.json(feedback);
    },

    fix(req: Request, res: Reply<'reportFixStarted'>) {
      if (!startFix(db, parseId(req.params.id), now())) throw notFound();
      res.status(204).end();
    },

    release(req: Request, res: Reply<'reportRelease'>) {
      const { status, version } = (req.body ?? {}) as Record<string, unknown>;
      if (status === 'success') {
        res.json({ completed: completeFeedback(db, release.feedbackIds, release.version, now()) });
      } else if (status === 'failed' && typeof version === 'string' && version.length > 0 && version.length <= 200) {
        // Lúc này deployer đã quay lại image cũ, nên app đang trả lời là bản cũ.
        reportFailedDeploy(db, version, release.version, now());
        res.json({ completed: [] });
      } else {
        throw invalidRequest('status phải là success, hoặc failed kèm version');
      }
    },
  };
}

import type { Request } from 'express';
import type { Reply } from '../api.ts';
import type { Db } from '../models/db.ts';
import { createFeedback, formatId, parseFeedback } from '../services/feedback.service.ts';
import type { WorkflowConfigService } from '../services/workflow-config.service.ts';
import { ok } from '../views/envelope.ts';

export function createFeedbackController(db: Db, workflows: WorkflowConfigService, appVersion: string, now: () => number) {
  return {
    send(req: Request, res: Reply<'sendFeedback'>) {
      const input = { ...parseFeedback(req.body), userId: res.locals.user.id, appVersion, workflowId: workflows.requireOpen(req.body?.workflowId) };
      res.status(201).json(ok({ id: formatId(createFeedback(db, input, now())) }));
    },
  };
}

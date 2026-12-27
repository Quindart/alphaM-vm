import type { Request } from 'express';
import type { Reply } from '../api.ts';
import { parsePhase, parseSnapshot, type WorkflowService } from '../services/workflow.service.ts';
import { ok } from '../views/envelope.ts';

export function createWorkflowController(workflow: WorkflowService, isAdmin: (email: string) => boolean) {
  return {
    show(_req: Request, res: Reply<'getWorkflow'>) {
      const { id, email } = res.locals.user;
      res.json(ok(workflow.roadmap(isAdmin(email) ? undefined : id)));
    },

    settings(req: Request, res: Reply<'getPhaseSettings'>) {
      res.set('Cache-Control', 'no-store').json(ok(workflow.settings(parsePhase(req.params.phase))));
    },

    receive(req: Request, res: Reply<'reportWorkflowSnapshot'>) {
      workflow.receive(parseSnapshot(req.body));
      res.status(204).end();
    },
  };
}

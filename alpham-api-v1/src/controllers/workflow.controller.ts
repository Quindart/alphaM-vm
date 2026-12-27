import type { Request, Response } from 'express';
import type { Reply, SessionLocals } from '../api.ts';
import type { WorkflowConfigService } from '../services/workflow-config.service.ts';
import { parsePhase, parseSnapshot, type WorkflowService } from '../services/workflow.service.ts';
import { ok } from '../views/envelope.ts';
import { parseId } from './input.ts';

const noStore = <T extends Response>(res: T): T => res.set('Cache-Control', 'no-store');

export function createWorkflowController(workflow: WorkflowService, configs: WorkflowConfigService, isAdmin: (email: string) => boolean) {
  const viewer = ({ user }: SessionLocals) => ({ id: user.id, isAdmin: isAdmin(user.email) });

  return {
    list(_req: Request, res: Reply<'listWorkflows'>) {
      res.json(ok(configs.list(viewer(res.locals))));
    },

    async create(req: Request, res: Reply<'createWorkflow'>) {
      noStore(res).status(201).json(ok(await configs.create(req.body)));
    },

    detail(req: Request, res: Reply<'getWorkflow'>) {
      noStore(res).json(ok(configs.detail(parseId(req.params.id))));
    },

    async update(req: Request, res: Reply<'updateWorkflow'>) {
      noStore(res).json(ok(await configs.update(parseId(req.params.id), req.body)));
    },

    roadmap(req: Request, res: Reply<'getRoadmap'>) {
      const id = parseId(req.params.id);
      const user = viewer(res.locals);
      configs.requireVisible(id, user);
      res.json(ok(workflow.roadmap(id, user.isAdmin ? undefined : user.id)));
    },

    settings(req: Request, res: Reply<'getPhaseSettings'>) {
      noStore(res).json(ok(workflow.settings(parseId(req.params.id), parsePhase(req.params.phase))));
    },

    configs(_req: Request, res: Reply<'listWorkflowConfigs'>) {
      noStore(res).json(configs.configs());
    },

    receive(req: Request, res: Reply<'reportWorkflowSnapshot'>) {
      workflow.receive(parseSnapshot(req.body));
      res.status(204).end();
    },
  };
}

import { api, unwrap } from '@/shared/api';
import type { PhaseKey, PhaseSettings, Roadmap, Workflow, WorkflowDetail, WorkflowInput } from '../model/types.ts';

export const listWorkflows = (): Promise<Workflow[]> => unwrap(api.GET('/api/v1/workflows'));

export const getWorkflow = (id: number): Promise<WorkflowDetail> =>
  unwrap(api.GET('/api/v1/workflows/{id}', { params: { path: { id } } }));

export const createWorkflow = (body: WorkflowInput): Promise<WorkflowDetail> => unwrap(api.POST('/api/v1/workflows', { body }));

export const updateWorkflow = (id: number, body: WorkflowInput): Promise<WorkflowDetail> =>
  unwrap(api.PATCH('/api/v1/workflows/{id}', { params: { path: { id } }, body }));

export const getRoadmap = (id: number): Promise<Roadmap> =>
  unwrap(api.GET('/api/v1/workflows/{id}/roadmap', { params: { path: { id } } }));

export const getPhaseSettings = (id: number, phase: PhaseKey): Promise<PhaseSettings> =>
  unwrap(api.GET('/api/v1/workflows/{id}/phases/{phase}/settings', { params: { path: { id, phase } } }));

import { api, unwrap } from '@/shared/api';
import type { PhaseKey, PhaseSettings, Workflow } from '../model/types.ts';

export const getWorkflow = (): Promise<Workflow> => unwrap(api.GET('/api/v1/workflow'));

export const getPhaseSettings = (phase: PhaseKey): Promise<PhaseSettings> =>
  unwrap(api.GET('/api/v1/workflow-phases/{phase}/settings', { params: { path: { phase } } }));

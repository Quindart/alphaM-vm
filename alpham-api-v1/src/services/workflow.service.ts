import type { Schemas } from '../api.ts';
import { invalidRequest, notFound } from '../errors.ts';
import type { Db } from '../models/db.ts';
import { findProgress } from '../models/progress.model.ts';
import { formatId } from './feedback.service.ts';
import type { WorkflowConfigService } from './workflow-config.service.ts';
import { applyPull, currentPhase, PHASE_KEYS, phasesOf, type PhaseKey } from './progress.service.ts';

type Snapshot = Schemas['WorkflowSnapshot'];
type Pull = Schemas['PullSnapshot'];
type PhaseSetting = Snapshot['settings'][number];

const FEEDBACK_LIMIT = 50;
const PULL_STATES: readonly unknown[] = ['open', 'closed', 'merged'] satisfies Pull['state'][];
const RUN_STATES: readonly unknown[] = ['running', 'success', 'failure', null] satisfies Pull['ci'][];

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const isPositive = (value: unknown): boolean => Number.isSafeInteger(value) && Number(value) > 0;
const isPhase = (value: unknown): value is PhaseKey => PHASE_KEYS.some((key) => key === value);

const isSetting = (value: unknown): value is PhaseSetting =>
  isRecord(value) &&
  isPhase(value.phase) &&
  typeof value.name === 'string' &&
  typeof value.value === 'string' &&
  typeof value.secret === 'boolean';

const isPull = (value: unknown): value is Pull =>
  isRecord(value) &&
  isPositive(value.feedbackId) &&
  isPositive(value.number) &&
  typeof value.url === 'string' &&
  /^https:\/\/github\.com\/[\w./-]+$/.test(value.url) &&
  PULL_STATES.includes(value.state) &&
  RUN_STATES.includes(value.ci) &&
  RUN_STATES.includes(value.build);

const isResult = (value: unknown): value is Schemas['WorkflowResult'] =>
  isRecord(value) &&
  isPositive(value.id) &&
  typeof value.revision === 'string' &&
  (value.error === null || (typeof value.error === 'string' && value.error.length <= 300));

export function parseSnapshot(body: unknown): Snapshot {
  const { settings, pulls, workflows } = isRecord(body) ? body : {};
  if (!Array.isArray(settings) || !settings.every(isSetting)) throw invalidRequest('settings sai định dạng');
  if (pulls !== null && !(Array.isArray(pulls) && pulls.every(isPull))) throw invalidRequest('pulls sai định dạng');
  if (workflows !== undefined && !(Array.isArray(workflows) && workflows.every(isResult))) throw invalidRequest('workflows sai định dạng');
  return { settings, pulls, ...(workflows ? { workflows } : {}) };
}

export function parsePhase(value: unknown): PhaseKey {
  if (!isPhase(value)) throw notFound();
  return value;
}

export interface WorkflowService {
  roadmap(workflowId: number, userId?: number): Schemas['Roadmap'];
  settings(workflowId: number, phase: PhaseKey): Schemas['PhaseSettings'];
  receive(snapshot: Snapshot): void;
}

export function createWorkflowService(db: Db, configs: WorkflowConfigService, now: () => number): WorkflowService {
  let settings: PhaseSetting[] = [];
  let syncedAt: string | null = null;
  let updatedAt: string | null = null;

  return {
    roadmap(workflowId, userId) {
      const feedback = findProgress(db, workflowId, userId).map((state) => {
        const phases = phasesOf(state);
        return {
          id: formatId(state.id),
          message: state.message,
          createdAt: new Date(state.createdAt).toISOString(),
          prUrl: state.prUrl,
          currentPhase: currentPhase(phases),
          phases,
        };
      });
      const countAt = (key: PhaseKey | null) => feedback.filter((item) => item.currentPhase === key).length;
      return {
        updatedAt,
        phases: PHASE_KEYS.map((key) => ({ key, count: countAt(key) })),
        completed: countAt(null),
        feedback: feedback.slice(0, FEEDBACK_LIMIT),
      };
    },

    settings: (workflowId, phase) =>
      configs.settings(workflowId, phase) ?? {
        syncedAt,
        settings: settings.filter((item) => item.phase === phase).map(({ name, value, secret }) => ({ name, value, secret })),
      },

    receive(snapshot) {
      const time = now();
      settings = snapshot.settings;
      syncedAt = new Date(time).toISOString();
      configs.seed(settings);
      configs.recordResults(snapshot.workflows ?? []);
      if (!snapshot.pulls) return;
      for (const pull of snapshot.pulls) applyPull(db, pull, time);
      updatedAt = new Date(time).toISOString();
    },
  };
}

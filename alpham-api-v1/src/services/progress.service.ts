import type { Schemas } from '../api.ts';
import { AppError } from '../errors.ts';
import { transaction, type Db } from '../models/db.ts';
import { reopenFeedback } from '../models/feedback.model.ts';
import { enqueue } from '../models/outbox.model.ts';
import { findProgressOf, saveProgress, type FeedbackState, type Progress } from '../models/progress.model.ts';
import { formatId, releaseFailedText } from './feedback-text.ts';

export type PhaseKey = Schemas['PhaseKey'];
type Phase = Schemas['PhaseProgress'];
type Pull = Schemas['PullSnapshot'];

export const PHASE_KEYS: readonly PhaseKey[] = ['received', 'notified', 'fix', 'checks', 'review', 'deploy', 'result'];

const time = (value: number | null): string | null => (value === null ? null : new Date(value).toISOString());

export function phasesOf(state: FeedbackState): Phase[] {
  const { prState, ci, release } = state;
  const deployed = state.status === 'done';
  const merged = prState === 'merged';
  const phase = (key: PhaseKey, status: Phase['status'], at: number | null = null): Phase => ({ key, status, at: time(at) });

  const notified = (): Phase =>
    state.firstSentAt === null ? phase('notified', 'running', state.createdAt) : phase('notified', 'done', state.firstSentAt);

  const fix = (): Phase => {
    if (prState || deployed) return phase('fix', 'done', state.prOpenedAt ?? state.deployedAt);
    if (state.hermesStartedAt !== null) return phase('fix', 'running', state.hermesStartedAt);
    return phase('fix', 'waiting');
  };

  const checks = (): Phase => {
    if (merged || deployed) return phase('checks', 'done', ci === 'success' ? state.ciAt : (state.prClosedAt ?? state.deployedAt));
    if (!prState) return phase('checks', 'waiting');
    if (ci === 'success') return phase('checks', 'done', state.ciAt);
    if (ci === 'failure') return phase('checks', 'failed', state.ciAt);
    if (prState === 'closed') return phase('checks', 'stopped', state.prClosedAt);
    return phase('checks', 'running', state.ciAt ?? state.prOpenedAt);
  };

  const review = (): Phase => {
    if (merged || deployed) return phase('review', 'done', state.prClosedAt ?? state.deployedAt);
    if (prState === 'closed') return phase('review', 'stopped', state.prClosedAt);
    if (prState === 'open' && ci === 'success') return phase('review', 'running', state.ciAt);
    return phase('review', 'waiting');
  };

  const deploy = (): Phase => {
    if (deployed) return phase('deploy', 'done', state.deployedAt);
    if (!merged) return phase('deploy', 'waiting');
    return phase('deploy', release === 'failure' ? 'failed' : 'running', state.releaseAt ?? state.prClosedAt);
  };

  const result = (): Phase => {
    if (!deployed) return phase('result', 'waiting');
    return state.unsent > 0 ? phase('result', 'running', state.deployedAt) : phase('result', 'done', state.lastSentAt);
  };

  return [phase('received', 'done', state.createdAt), notified(), fix(), checks(), review(), deploy(), result()];
}

export function currentPhase(phases: Phase[]): PhaseKey | null {
  const furthest = phases.findLastIndex(({ status }) => status !== 'waiting');
  const index = phases[furthest]!.status === 'done' ? furthest + 1 : furthest;
  return phases[index]?.key ?? null;
}

export function toProgress(state: FeedbackState): Schemas['FeedbackProgress'] {
  const phases = phasesOf(state);
  return {
    id: formatId(state.id),
    message: state.message,
    createdAt: new Date(state.createdAt).toISOString(),
    prUrl: state.prUrl,
    currentPhase: currentPhase(phases),
    phases,
    closure: state.closedAt === null ? null : { at: new Date(state.closedAt).toISOString(), reason: state.closeReason! },
  };
}

export const isClosable = ({ closedAt, status, prState }: Pick<FeedbackState, 'closedAt' | 'status' | 'prState'>): boolean =>
  closedAt === null && status !== 'done' && (prState === null || prState === 'closed');

export function startFix(db: Db, id: number, now: number): boolean {
  return transaction(db, () => {
    const state = findProgressOf(db, id);
    if (!state) return false;
    if (state.closedAt !== null) throw new AppError(409, 'FEEDBACK_CLOSED', 'Góp ý đã đóng, mở lại trong app trước khi sửa');
    if (state.hermesStartedAt === null && state.status !== 'done') {
      saveProgress(db, id, { ...state, hermesStartedAt: now });
      enqueue(db, id, `*${formatId(id)}* · Hermes bắt đầu sửa`, now);
    }
    return true;
  });
}

function nextProgress(previous: Progress, pull: Pull, now: number): Progress {
  const samePull = previous.prNumber === pull.number;
  const ci = pull.ci ?? (samePull ? previous.ci : null);
  const release = pull.build === 'running' || pull.build === 'failure' ? pull.build : samePull ? previous.release : null;
  const closed = pull.state !== 'open';
  return {
    hermesStartedAt: previous.hermesStartedAt,
    prNumber: pull.number,
    prUrl: pull.url,
    prState: pull.state,
    prOpenedAt: samePull ? previous.prOpenedAt : now,
    prClosedAt: closed ? (samePull && previous.prState === pull.state ? previous.prClosedAt : now) : null,
    ci,
    ciAt: samePull && previous.ci === ci ? previous.ciAt : ci && now,
    release,
    releaseAt: samePull && previous.release === release ? previous.releaseAt : release && now,
    deployedAt: previous.deployedAt,
  };
}

function milestones(id: number, previous: Progress, next: Progress): string[] {
  const name = `*${formatId(id)}*`;
  const link = `<${next.prUrl}|PR #${next.prNumber}>`;
  const samePull = previous.prNumber === next.prNumber;
  const entered = (check: (progress: Progress) => boolean) => check(next) && !(samePull && check(previous));
  const texts: string[] = [];
  if (entered(({ prState }) => prState === 'open')) texts.push(`${name} · đã mở ${link}`);
  if (entered(({ prState, ci }) => prState === 'open' && ci === 'failure')) texts.push(`${name} · CI thất bại ở ${link}`);
  if (entered(({ prState, ci }) => prState === 'open' && ci === 'success')) {
    texts.push(`${name} · CI đã xanh, ${link} chờ người duyệt merge`);
  }
  if (entered(({ prState }) => prState === 'closed')) texts.push(`${name} · ${link} đã đóng, tạm dừng góp ý này`);
  if (entered(({ prState }) => prState === 'merged')) texts.push(`${name} · ${link} đã merge, đang build và deploy`);
  if (entered(({ prState, release }) => prState === 'merged' && release === 'failure')) texts.push(releaseFailedText(id));
  return texts;
}

export function applyPull(db: Db, snapshot: Pull, now: number): void {
  transaction(db, () => {
    const previous = findProgressOf(db, snapshot.feedbackId);
    if (!previous || previous.status === 'done') return;
    if (previous.prNumber !== null && snapshot.number < previous.prNumber) return;
    const merged = previous.prNumber === snapshot.number && previous.prState === 'merged';
    const pull: Pull = merged ? { ...snapshot, state: 'merged', ci: previous.ci } : snapshot;
    const next = nextProgress(previous, pull, now);
    saveProgress(db, snapshot.feedbackId, next);
    if (next.prState !== 'closed') reopenFeedback(db, snapshot.feedbackId);
    for (const text of milestones(snapshot.feedbackId, previous, next)) enqueue(db, snapshot.feedbackId, text, now);
  });
}

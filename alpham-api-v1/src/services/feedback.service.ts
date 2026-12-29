import type { Schemas } from '../api.ts';
import { AppError, invalidRequest, notFound } from '../errors.ts';
import { transaction, type Db } from '../models/db.ts';
import {
  closeFeedback,
  countFeedback,
  findFeedback,
  insertFeedback,
  markFeedbackDone,
  reopenFeedback,
  type FeedbackInput,
} from '../models/feedback.model.ts';
import { enqueue } from '../models/outbox.model.ts';
import { failMergedReleases, findManaged, findManagedOf, markDeployed, saveProgress, type ManagedState } from '../models/progress.model.ts';
import { escapeSlack, formatId, releaseFailedText } from './feedback-text.ts';
import { isClosable, startFix, toProgress } from './progress.service.ts';
import type { WorkflowConfigService } from './workflow-config.service.ts';

/** Dạng trả cho Hermes: cố ý không có thông tin tài khoản. */
export type PublicFeedback = Schemas['Feedback'];

export function parseFeedback(body: unknown): { message: string; page: string } {
  const { message, page } = (body ?? {}) as Record<string, unknown>;
  const text = typeof message === 'string' ? message.trim() : '';
  if (text.length < 1 || text.length > 2000) throw invalidRequest('Nội dung phải có từ 1 đến 2000 ký tự');
  return { message: text, page: typeof page === 'string' ? page.slice(0, 200) : '/' };
}

/** Feedback và tin Slack được ghi cùng transaction nên không thể có cái này mà thiếu cái kia. */
export function createFeedback(db: Db, input: FeedbackInput, now: number): number {
  return transaction(db, () => {
    const id = insertFeedback(db, input, now);
    const quote = escapeSlack(input.message).replace(/^/gm, '> ');
    enqueue(
      db,
      id,
      `*${formatId(id)}* · feedback mới\n${quote}\nTrang: ${escapeSlack(input.page)} · Bản: ${escapeSlack(input.appVersion)}`,
      now,
    );
    return id;
  });
}

export function getFeedback(db: Db, id: number): PublicFeedback | undefined {
  const row = findFeedback(db, id);
  return row && { ...row, id: formatId(row.id), createdAt: new Date(row.createdAt).toISOString() };
}

/** Đánh dấu đã deploy và xếp tin báo. Gọi lại nhiều lần không báo trùng. */
export function completeFeedback(db: Db, ids: number[], version: string, now: number): string[] {
  return transaction(db, () => {
    const completed = ids.filter((id) => markFeedbackDone(db, id));
    for (const id of completed) {
      markDeployed(db, id, now);
      enqueue(db, id, `*${formatId(id)}* đã deploy · bản ${escapeSlack(version)}`, now);
    }
    return completed.map(formatId);
  });
}

export function reportFailedDeploy(db: Db, failedVersion: string, runningVersion: string, now: number): void {
  transaction(db, () => {
    enqueue(db, null, `Deploy bản ${escapeSlack(failedVersion)} thất bại. Đang chạy lại bản ${escapeSlack(runningVersion)}.`, now);
    for (const id of failMergedReleases(db, now)) enqueue(db, id, releaseFailedText(id), now);
  });
}

const toManaged = (state: ManagedState): Schemas['ManagedFeedback'] => ({
  progress: toProgress(state),
  page: state.page,
  appVersion: state.appVersion,
  workflow: { id: state.workflowId, name: state.workflowName },
  sender: { name: state.senderName, email: state.senderEmail },
  closable: isClosable(state),
});

function refusal({ status, prState }: ManagedState): string {
  if (status === 'done') return 'Góp ý đã deploy nên không đóng được';
  if (prState === 'merged') return 'Bản sửa đã được merge nên không đóng được góp ý';
  return 'Góp ý đang có bản sửa mở, hãy đóng pull request trước';
}

export function setClosure(db: Db, id: number, closeReason: string | null, now: number): Schemas['ManagedFeedback'] {
  return transaction(db, () => {
    const state = findManagedOf(db, id);
    if (!state) throw notFound();
    if ((state.closedAt !== null) === (closeReason !== null)) return toManaged(state);
    if (closeReason === null) {
      reopenFeedback(db, id);
      if (state.prState === null && state.hermesStartedAt !== null) saveProgress(db, id, { ...state, hermesStartedAt: null });
      enqueue(db, id, `*${formatId(id)}* đã mở lại`, now);
    } else {
      if (!isClosable(state)) throw new AppError(409, 'FEEDBACK_IN_PROGRESS', refusal(state));
      closeFeedback(db, id, closeReason, now);
      enqueue(db, id, `*${formatId(id)}* đã đóng · lý do: ${escapeSlack(closeReason)}`, now);
    }
    return toManaged(findManagedOf(db, id)!);
  });
}

export interface FeedbackServiceOptions {
  db: Db;
  workflows: Pick<WorkflowConfigService, 'requireOpen'>;
  release: { version: string; feedbackIds: number[] };
  now: () => number;
}

export interface FeedbackService {
  checkHealth(): Schemas['Health'];
  send(userId: number, body: unknown): string;
  read(id: number): PublicFeedback;
  list(): Schemas['ManagedFeedback'][];
  setClosure(id: number, closeReason: string | null): Schemas['ManagedFeedback'];
  startFix(id: number): void;
  completeRelease(): string[];
  reportFailedDeploy(version: string): void;
}

export function createFeedbackService({ db, workflows, release, now }: FeedbackServiceOptions): FeedbackService {
  return {
    checkHealth() {
      countFeedback(db);
      return { status: 'ok', version: release.version };
    },

    send(userId, body) {
      const input = parseFeedback(body);
      const workflowId = workflows.requireOpen((body as { workflowId?: unknown }).workflowId);
      return formatId(createFeedback(db, { ...input, userId, workflowId, appVersion: release.version }, now()));
    },

    read(id) {
      const feedback = getFeedback(db, id);
      if (!feedback) throw notFound();
      return feedback;
    },

    list: () => findManaged(db).map(toManaged),
    setClosure: (id, closeReason) => setClosure(db, id, closeReason, now()),

    startFix(id) {
      if (!startFix(db, id, now())) throw notFound();
    },

    completeRelease: () => completeFeedback(db, release.feedbackIds, release.version, now()),
    reportFailedDeploy: (version) => reportFailedDeploy(db, version, release.version, now()),
  };
}

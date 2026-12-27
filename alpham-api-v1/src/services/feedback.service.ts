import type { Schemas } from '../api.ts';
import { invalidRequest } from '../errors.ts';
import { transaction, type Db } from '../models/db.ts';
import { findFeedback, insertFeedback, markFeedbackDone, type FeedbackInput } from '../models/feedback.model.ts';
import { enqueue } from '../models/outbox.model.ts';
import { failMergedReleases, markDeployed } from '../models/progress.model.ts';

/** Dạng trả cho Hermes: cố ý không có thông tin tài khoản. */
export type PublicFeedback = Schemas['Feedback'];

export const formatId = (id: number): string => `FB-${id}`;

/** Chặn khách chèn <!channel>, mention hay link giả vào tin Slack. */
const escapeSlack = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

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

export const releaseFailedText = (id: number): string => `*${formatId(id)}* · build hoặc deploy lỗi`;

export function reportFailedDeploy(db: Db, failedVersion: string, runningVersion: string, now: number): void {
  transaction(db, () => {
    enqueue(db, null, `Deploy bản ${escapeSlack(failedVersion)} thất bại. Đang chạy lại bản ${escapeSlack(runningVersion)}.`, now);
    for (const id of failMergedReleases(db, now)) enqueue(db, id, releaseFailedText(id), now);
  });
}

import type { Schemas } from '../api.ts';
import type { Db } from './db.ts';
import { DEFAULT_WORKFLOW_ID } from './workflow.model.ts';

export interface Progress {
  hermesStartedAt: number | null;
  prNumber: number | null;
  prUrl: string | null;
  prState: Schemas['PullSnapshot']['state'] | null;
  prOpenedAt: number | null;
  prClosedAt: number | null;
  ci: Schemas['PullSnapshot']['ci'];
  ciAt: number | null;
  release: 'running' | 'failure' | null;
  releaseAt: number | null;
  deployedAt: number | null;
}

export interface FeedbackState extends Progress {
  id: number;
  message: string;
  createdAt: number;
  status: Schemas['Feedback']['status'];
  firstSentAt: number | null;
  lastSentAt: number | null;
  unsent: number;
  closedAt: number | null;
  closeReason: string | null;
}

export interface ManagedState extends FeedbackState {
  page: string;
  appVersion: string;
  workflowId: number;
  workflowName: string;
  senderName: string;
  senderEmail: string;
}

const COLUMNS = `f.id, f.message, f.created_at AS createdAt, f.status, f.closed_at AS closedAt, f.close_reason AS closeReason,
    (SELECT min(sent_at) FROM outbox WHERE feedback_id = f.id) AS firstSentAt,
    (SELECT max(sent_at) FROM outbox WHERE feedback_id = f.id) AS lastSentAt,
    (SELECT count(*) FROM outbox WHERE feedback_id = f.id AND sent_at IS NULL) AS unsent,
    p.hermes_started_at AS hermesStartedAt, p.pr_number AS prNumber, p.pr_url AS prUrl, p.pr_state AS prState,
    p.pr_opened_at AS prOpenedAt, p.pr_closed_at AS prClosedAt, p.ci, p.ci_at AS ciAt,
    p.release, p.release_at AS releaseAt, p.deployed_at AS deployedAt`;

const FROM = 'FROM feedback f LEFT JOIN feedback_progress p ON p.feedback_id = f.id';

const SELECT = `SELECT ${COLUMNS} ${FROM}`;

const SELECT_MANAGED = `SELECT ${COLUMNS}, f.page, f.app_version AS appVersion, w.id AS workflowId, w.name AS workflowName,
    u.name AS senderName, u.email AS senderEmail
  ${FROM}
  JOIN users u ON u.id = f.user_id
  JOIN workflows w ON w.id = coalesce(f.workflow_id, ${DEFAULT_WORKFLOW_ID})`;

export function findProgress(db: Db, workflowId = DEFAULT_WORKFLOW_ID, userId?: number): FeedbackState[] {
  const where = `${SELECT} WHERE coalesce(f.workflow_id, ${DEFAULT_WORKFLOW_ID}) = ?`;
  const rows =
    userId === undefined
      ? db.prepare(`${where} ORDER BY f.id DESC`).all(workflowId)
      : db.prepare(`${where} AND f.user_id = ? ORDER BY f.id DESC`).all(workflowId, userId);
  return rows as unknown as FeedbackState[];
}

export function findProgressOf(db: Db, id: number): FeedbackState | undefined {
  return db.prepare(`${SELECT} WHERE f.id = ?`).get(id) as unknown as FeedbackState | undefined;
}

export function findManaged(db: Db): ManagedState[] {
  return db.prepare(`${SELECT_MANAGED} ORDER BY f.id DESC`).all() as unknown as ManagedState[];
}

export function findManagedOf(db: Db, id: number): ManagedState | undefined {
  return db.prepare(`${SELECT_MANAGED} WHERE f.id = ?`).get(id) as unknown as ManagedState | undefined;
}

export function saveProgress(db: Db, id: number, progress: Progress): void {
  db.prepare(
    `INSERT OR REPLACE INTO feedback_progress
       (feedback_id, hermes_started_at, pr_number, pr_url, pr_state, pr_opened_at, pr_closed_at, ci, ci_at, release, release_at, deployed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    progress.hermesStartedAt,
    progress.prNumber,
    progress.prUrl,
    progress.prState,
    progress.prOpenedAt,
    progress.prClosedAt,
    progress.ci,
    progress.ciAt,
    progress.release,
    progress.releaseAt,
    progress.deployedAt,
  );
}

export function markDeployed(db: Db, id: number, now: number): void {
  db.prepare(
    `INSERT INTO feedback_progress (feedback_id, deployed_at) VALUES (?, ?)
     ON CONFLICT (feedback_id) DO UPDATE SET deployed_at = excluded.deployed_at`,
  ).run(id, now);
}

export function failMergedReleases(db: Db, now: number): number[] {
  const rows = db
    .prepare(
      `UPDATE feedback_progress SET release = 'failure', release_at = ?
       WHERE pr_state = 'merged' AND release IS NOT 'failure'
         AND feedback_id IN (SELECT id FROM feedback WHERE status <> 'done')
       RETURNING feedback_id AS id`,
    )
    .all(now) as { id: number }[];
  return rows.map(({ id }) => id);
}

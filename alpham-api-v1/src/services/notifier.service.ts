import type { Db } from '../models/db.ts';
import { markFailed, markSent, nextDue } from '../models/outbox.model.ts';
import { SlackError, type PostMessage, type SlackTarget } from '../integrations/slack.ts';

export interface Notifier {
  /** Gửi mọi tin tới hạn. */
  tick(): Promise<void>;
  start(intervalMs?: number): void;
  stop(): void;
}

export function createNotifier(db: Db, post: PostMessage, targetOf: (workflowId: number | null) => SlackTarget | null, now: () => number = Date.now): Notifier {
  let running = false;
  let timer: NodeJS.Timeout | undefined;

  async function tick(): Promise<void> {
    if (running) return;
    running = true;
    try {
      for (let item = nextDue(db, now()); item; item = nextDue(db, now())) {
        let ts: string;
        try {
          const target = targetOf(item.workflowId);
          if (!target) throw new SlackError('workflow chưa có cấu hình dùng được');
          ts = await post(target, item.text, item.threadTs);
        } catch (error) {
          markFailed(db, item, now(), error instanceof SlackError ? error.retryAfterMs : 0);
          console.error(`Gửi Slack lỗi, tin ${item.id}, lần ${item.attempts + 1}: ${(error as Error).message}`);
          continue;
        }
        markSent(db, item, ts, now());
      }
    } finally {
      running = false;
    }
  }

  return {
    tick,
    start(intervalMs = 2_000) {
      timer ??= setInterval(() => {
        tick().catch((error) => console.error('Notifier lỗi:', error));
      }, intervalMs);
    },
    stop() {
      clearInterval(timer);
      timer = undefined;
    },
  };
}

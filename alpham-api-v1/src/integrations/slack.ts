export class SlackError extends Error {
  readonly retryAfterMs: number;
  constructor(message: string, retryAfterMs = 0) {
    super(message);
    this.retryAfterMs = retryAfterMs;
  }
}

export interface SlackTarget {
  token: string;
  channel: string;
}

/** Gửi tin và trả về ts của tin đó. */
export type PostMessage = (target: SlackTarget, text: string, threadTs: string | null) => Promise<string>;

export function createSlack(apiUrl: string): PostMessage {
  return async ({ token, channel }, text, threadTs) => {
    const response = await fetch(`${apiUrl}/chat.postMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8', authorization: `Bearer ${token}` },
      body: JSON.stringify({
        channel,
        text,
        unfurl_links: false,
        unfurl_media: false,
        ...(threadTs ? { thread_ts: threadTs } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new SlackError(`HTTP ${response.status}`, (Number(response.headers.get('retry-after')) || 0) * 1000);
    }
    const body = (await response.json()) as { ok: boolean; ts?: string; error?: string };
    if (!body.ok || !body.ts) throw new SlackError(body.error ?? 'unknown_error');
    return body.ts;
  };
}

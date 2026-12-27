export type CheckResult = 'ok' | 'invalid' | 'not_found' | 'not_in_channel' | 'unreachable';
export type Provider = 'anthropic' | 'openrouter' | 'openai';

export interface Checker {
  botToken(token: string): Promise<CheckResult>;
  appToken(token: string): Promise<CheckResult>;
  channel(token: string, channel: string): Promise<CheckResult>;
  greet(token: string, channel: string, text: string): Promise<CheckResult>;
  ai(provider: Provider, model: string, apiKey: string): Promise<CheckResult>;
}

const TIMEOUT_MS = 10_000;
const CHANNEL_ERRORS: Record<string, CheckResult> = {
  not_in_channel: 'not_in_channel',
  channel_not_found: 'not_in_channel',
  is_archived: 'not_found',
  ratelimited: 'unreachable',
};
const AI_URLS: Record<Provider, string> = {
  anthropic: 'https://api.anthropic.com',
  openrouter: 'https://openrouter.ai',
  openai: 'https://api.openai.com',
};

export function createChecker(options: { slackApiUrl: string; aiApiUrl?: string | undefined }): Checker {
  async function slack(method: string, token: string, body: Record<string, string> = {}): Promise<CheckResult> {
    try {
      const response = await fetch(`${options.slackApiUrl}/${method}`, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', authorization: `Bearer ${token}` },
        body: new URLSearchParams(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) return 'unreachable';
      const { ok, error } = (await response.json()) as { ok: boolean; error?: string };
      return ok ? 'ok' : (CHANNEL_ERRORS[error ?? ''] ?? 'invalid');
    } catch {
      return 'unreachable';
    }
  }

  return {
    botToken: (token) => slack('auth.test', token),
    appToken: (token) => slack('apps.connections.open', token),
    channel: (token, channel) => slack('conversations.history', token, { channel, limit: '1' }),
    greet: (token, channel, text) => slack('chat.postMessage', token, { channel, text }),

    async ai(provider, model, apiKey) {
      const path = provider === 'openrouter' ? '/api/v1/key' : `/v1/models/${encodeURIComponent(model)}`;
      const headers: Record<string, string> =
        provider === 'anthropic' ? { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' } : { authorization: `Bearer ${apiKey}` };
      try {
        const { ok, status } = await fetch((options.aiApiUrl ?? AI_URLS[provider]) + path, {
          headers,
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (ok) return 'ok';
        if (status === 401 || status === 403) return 'invalid';
        return status === 404 ? 'not_found' : 'unreachable';
      } catch {
        return 'unreachable';
      }
    },
  };
}

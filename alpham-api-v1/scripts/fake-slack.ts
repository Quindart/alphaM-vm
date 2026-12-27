import { createServer, type Server } from 'node:http';

export interface SlackMessage {
  token: string;
  channel: string;
  text: string;
  thread_ts?: string;
}

export function createFakeServices(onMessage: (message: SlackMessage, ts: string) => void = () => {}): {
  server: Server;
  messages: SlackMessage[];
  requests: string[];
} {
  const messages: SlackMessage[] = [];
  const requests: string[] = [];
  const server = createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const token = String(req.headers.authorization ?? req.headers['x-api-key'] ?? '').replace('Bearer ', '');
    const path = req.url!.split('?')[0]!;
    requests.push(path);
    const reply = (status: number, body: unknown) => {
      res.writeHead(status, { 'content-type': 'application/json', connection: 'close' });
      res.end(JSON.stringify(body));
    };
    if (!/^\/api\/(chat|auth|apps|conversations)\./.test(path)) {
      if (token.includes('sai')) return reply(401, { error: 'unauthorized' });
      return reply(path.includes('khong-co') ? 404 : 200, {});
    }
    if (token.includes('sai')) return reply(200, { ok: false, error: 'invalid_auth' });
    const isJson = req.headers['content-type']?.startsWith('application/json');
    const body = (isJson ? JSON.parse(raw) : Object.fromEntries(new URLSearchParams(raw))) as Partial<SlackMessage>;
    const channel = body.channel ?? '';
    if (channel.includes('CHUAMOI')) return reply(200, { ok: false, error: 'not_in_channel' });
    if (!path.endsWith('/chat.postMessage')) return reply(200, { ok: true });
    const message = { token, channel, text: body.text ?? '', ...(body.thread_ts ? { thread_ts: body.thread_ts } : {}) };
    messages.push(message);
    const ts = `${messages.length}.000`;
    onMessage(message, ts);
    reply(200, { ok: true, ts });
  });
  return { server, messages, requests };
}

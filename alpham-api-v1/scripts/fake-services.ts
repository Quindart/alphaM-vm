import { createServer } from 'node:http';
import { createFakeGoogle } from './fake-google.ts';

let count = 0;
createServer(async (req, res) => {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  const { text, thread_ts } = JSON.parse(raw || '{}') as { text?: string; thread_ts?: string };
  const ts = `${++count}.000`;
  console.log(`\n[ts ${ts}${thread_ts ? `, trả lời thread ${thread_ts}` : ''}]\n${text}`);
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ ok: true, ts }));
}).listen(4000, '127.0.0.1', () => console.log('Slack giả ở http://127.0.0.1:4000/api'));

const google = await createFakeGoogle({
  clientId: 'fake-client-id',
  clientSecret: 'fake-client-secret',
  redirectUrl: 'http://localhost:5173/api/v1/auth/google/callback',
});
google.listen(4001, '127.0.0.1', () => console.log('Google giả ở http://127.0.0.1:4001'));

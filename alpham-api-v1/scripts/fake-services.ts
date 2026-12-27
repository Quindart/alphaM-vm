import { createFakeGoogle } from './fake-google.ts';
import { createFakeServices } from './fake-slack.ts';

createFakeServices(({ channel, text, thread_ts }, ts) => {
  console.log(`\n[${channel}, ts ${ts}${thread_ts ? `, trả lời thread ${thread_ts}` : ''}]\n${text}`);
}).server.listen(4000, '127.0.0.1', () => console.log('Slack giả ở http://127.0.0.1:4000/api'));

const google = await createFakeGoogle({
  clientId: 'fake-client-id',
  clientSecret: 'fake-client-secret',
  redirectUrl: 'http://localhost:5173/api/v1/auth/google/callback',
});
google.listen(4001, '127.0.0.1', () => console.log('Google giả ở http://127.0.0.1:4001'));

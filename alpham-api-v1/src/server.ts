import { createApp } from './app.ts';
import { loadConfig } from './config.ts';
import { createGoogle } from './integrations/google.ts';
import { createSlack } from './integrations/slack.ts';
import { openDb } from './models/db.ts';
import { loadRelease } from './release.ts';
import { createNotifier } from './services/notifier.service.ts';

const config = loadConfig(process.env);
const release = loadRelease(config.releaseFile);
const db = openDb(config.databasePath);
const notifier = createNotifier(
  db,
  createSlack({ apiUrl: config.slackApiUrl, token: config.slackBotToken, channel: config.slackChannelId }),
);

const app = createApp({
  db,
  google: createGoogle({
    issuerUrl: config.googleIssuerUrl,
    clientId: config.googleClientId,
    clientSecret: config.googleClientSecret,
    redirectUrl: `${config.publicBaseUrl}/api/v1/auth/google/callback`,
  }),
  publicBaseUrl: config.publicBaseUrl,
  hermesToken: config.hermesToken,
  deployerToken: config.deployerToken,
  adminEmails: config.adminEmails,
  release,
});
const server = app.listen(config.port, (error) => {
  if (error) throw error;
  console.log(`AlphaM VM bản ${release.version} chạy ở cổng ${config.port}`);
  notifier.start();
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    notifier.stop();
    server.close(() => process.exit(0));
    server.closeIdleConnections();
    setTimeout(() => process.exit(0), 5_000).unref();
  });
}

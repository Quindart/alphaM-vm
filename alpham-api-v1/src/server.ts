import { createApp } from './app.ts';
import { loadConfig } from './config.ts';
import { createChecker } from './integrations/checker.ts';
import { createGoogle } from './integrations/google.ts';
import { createSlack } from './integrations/slack.ts';
import { openDb } from './models/db.ts';
import { loadRelease } from './release.ts';
import { createNotifier } from './services/notifier.service.ts';
import { createWorkflowConfigService } from './services/workflow-config.service.ts';

const config = loadConfig(process.env);
const release = loadRelease(config.releaseFile);
const db = openDb(config.databasePath);
const slackDefaults = { token: config.slackBotToken, channel: config.slackChannelId };
const checker = createChecker({ slackApiUrl: config.slackApiUrl, aiApiUrl: config.aiApiUrl });
const { encryptionKey } = config;
const workflows = createWorkflowConfigService({ db, encryptionKey, slackDefaults, checker, now: Date.now });
const notifier = createNotifier(db, createSlack(config.slackApiUrl), workflows.slackTarget);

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
  encryptionKey,
  slackDefaults,
  checker,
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

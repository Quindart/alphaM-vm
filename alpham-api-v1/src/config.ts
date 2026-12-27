export interface Config {
  port: number;
  databasePath: string;
  publicBaseUrl: string;
  googleIssuerUrl: string;
  googleClientId: string;
  googleClientSecret: string;
  slackApiUrl: string;
  slackBotToken: string;
  slackChannelId: string;
  hermesToken: string;
  deployerToken: string;
  adminEmails: string[];
  encryptionKey: string | null;
  aiApiUrl: string | undefined;
  releaseFile: string;
}

const REQUIRED = [
  'DATABASE_PATH',
  'PUBLIC_BASE_URL',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'SLACK_FEEDBACK_BOT_TOKEN',
  'SLACK_FEEDBACK_CHANNEL_ID',
  'INTERNAL_HERMES_TOKEN',
  'INTERNAL_DEPLOYER_TOKEN',
] as const;

function parseBaseUrl(value: string): string {
  const url = URL.canParse(value) ? new URL(value) : undefined;
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.href !== `${url.origin}/`) {
    throw new Error('PUBLIC_BASE_URL phải có dạng https://ten-mien, không kèm đường dẫn');
  }
  return url.origin;
}

/** Đọc cấu hình. Lỗi chỉ nêu tên biến, không bao giờ in giá trị. */
export function loadConfig(env: Record<string, string | undefined>): Config {
  const missing = REQUIRED.filter((name) => !env[name]?.trim());
  if (missing.length > 0) {
    throw new Error(`Thiếu biến môi trường: ${missing.join(', ')}`);
  }
  if (env.INTERNAL_HERMES_TOKEN === env.INTERNAL_DEPLOYER_TOKEN) {
    throw new Error('INTERNAL_HERMES_TOKEN và INTERNAL_DEPLOYER_TOKEN phải khác nhau');
  }
  const port = Number(env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT không hợp lệ');
  }
  const encryptionKey = env.WORKFLOW_ENCRYPTION_KEY || null;
  if (encryptionKey !== null && !/^[0-9a-f]{64}$/i.test(encryptionKey)) {
    throw new Error('WORKFLOW_ENCRYPTION_KEY phải là 64 ký tự hex');
  }
  return {
    port,
    databasePath: env.DATABASE_PATH!,
    publicBaseUrl: parseBaseUrl(env.PUBLIC_BASE_URL!),
    googleIssuerUrl: env.GOOGLE_ISSUER_URL || 'https://accounts.google.com',
    googleClientId: env.GOOGLE_CLIENT_ID!,
    googleClientSecret: env.GOOGLE_CLIENT_SECRET!,
    slackApiUrl: env.SLACK_API_URL || 'https://slack.com/api',
    slackBotToken: env.SLACK_FEEDBACK_BOT_TOKEN!,
    slackChannelId: env.SLACK_FEEDBACK_CHANNEL_ID!,
    hermesToken: env.INTERNAL_HERMES_TOKEN!,
    deployerToken: env.INTERNAL_DEPLOYER_TOKEN!,
    adminEmails: (env.ADMIN_EMAILS ?? '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
    encryptionKey,
    aiApiUrl: env.AI_API_URL || undefined,
    releaseFile: env.RELEASE_FILE || 'release.json',
  };
}

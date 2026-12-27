import type { Schemas } from '../api.ts';
import { invalidRequest } from '../errors.ts';
import type { Provider } from '../integrations/checker.ts';
import type { PhaseKey } from './progress.service.ts';

export type Config = Schemas['WorkflowConfig'];
export type Field = keyof Config | 'name' | 'enabled';
export type Fields = Partial<Record<Field, string>>;
export type SnapshotSettings = Schemas['WorkflowSnapshot']['settings'];

export const MAX_NAME = 40;
export const PROVIDER_KEYS: Record<Provider, string> = {
  anthropic: 'ANTHROPIC_API_KEY',
  openrouter: 'OPENROUTER_API_KEY',
  openai: 'OPENAI_API_KEY',
};
export const AI_FIELDS = ['provider', 'model', 'apiKey'] as const;
const INHERITED = ['feedbackBotToken', 'allowedUsers', ...AI_FIELDS] as const;
const FORMATS: Record<keyof Config, [RegExp, string]> = {
  channelId: [/^[CG][A-Z0-9]+$/, 'Channel ID có dạng C0123ABCD'],
  hermesBotToken: [/^xoxb-[\w-]+$/, 'Token có dạng xoxb-…'],
  hermesAppToken: [/^xapp-[\w-]+$/, 'Token có dạng xapp-…'],
  feedbackBotToken: [/^xoxb-[\w-]+$/, 'Token có dạng xoxb-…'],
  allowedUsers: [/^[UW][A-Z0-9]+(,[UW][A-Z0-9]+)*$/, 'ID có dạng U0123ABCD, cách nhau bằng dấu phẩy'],
  provider: [/^(anthropic|openrouter|openai)$/, 'Chọn một nhà cung cấp'],
  model: [/^[\w./:-]{1,100}$/, 'Tên model không hợp lệ'],
  apiKey: [/^[\x21-\x7e]{1,500}$/, 'Key không hợp lệ'],
};
export const CONFIG_FIELDS = Object.keys(FORMATS) as (keyof Config)[];
export const EMPTY = Object.fromEntries(CONFIG_FIELDS.map((field) => [field, ''])) as unknown as Config;

export function reject(fields: Fields): void {
  if (Object.keys(fields).length > 0) throw invalidRequest('Kiểm tra lại các ô được đánh dấu', fields as Record<string, string>);
}

export function formatErrors(config: Config, mayInherit: boolean): Fields {
  const errors: Fields = {};
  const customAi = AI_FIELDS.some((field) => config[field] !== '');
  for (const field of CONFIG_FIELDS) {
    const [pattern, message] = FORMATS[field];
    if (config[field] !== '') {
      if (!pattern.test(config[field])) errors[field] = message;
      continue;
    }
    const isAi = AI_FIELDS.some((name) => name === field);
    if (isAi && mayInherit && customAi) errors[field] = 'Điền đủ nhà cung cấp, model và key, hoặc để trống cả ba';
    else if (!mayInherit || !INHERITED.some((name) => name === field)) errors[field] = 'Không được để trống';
  }
  return errors;
}

export function inherit(own: Config, base: Config | null): Config | null {
  const config = { ...own };
  if (base) {
    for (const field of ['feedbackBotToken', 'allowedUsers'] as const) config[field] ||= base[field];
    if (!own.provider) Object.assign(config, { provider: base.provider, model: base.model, apiKey: base.apiKey });
  }
  return CONFIG_FIELDS.every((field) => config[field] !== '') ? config : null;
}

export function configFromEnv(settings: SnapshotSettings): Config | null {
  const read = (phase: PhaseKey, name: string) => settings.find((item) => item.phase === phase && item.name === name)?.value ?? '';
  const provider = (Object.keys(PROVIDER_KEYS) as Provider[]).find((name) => read('fix', PROVIDER_KEYS[name]) !== '');
  if (!provider) return null;
  const config: Config = {
    channelId: read('notified', 'SLACK_FEEDBACK_CHANNEL_ID'),
    hermesBotToken: read('fix', 'SLACK_BOT_TOKEN'),
    hermesAppToken: read('fix', 'SLACK_APP_TOKEN'),
    feedbackBotToken: read('notified', 'SLACK_FEEDBACK_BOT_TOKEN'),
    allowedUsers: read('fix', 'SLACK_ALLOWED_USERS').replaceAll(' ', ''),
    provider,
    model: read('fix', 'model.default'),
    apiKey: read('fix', PROVIDER_KEYS[provider]),
  };
  return Object.keys(formatErrors(config, false)).length === 0 ? config : null;
}

interface Input {
  name?: string;
  enabled?: boolean;
  config: Partial<Config>;
}

export function parseInput(body: unknown): Input {
  const values = (body ?? {}) as Record<string, unknown>;
  const errors: Fields = {};
  const input: Input = { config: {} };
  if (values.name !== undefined) {
    const name = typeof values.name === 'string' ? values.name.trim() : '';
    if (name.length < 1 || name.length > MAX_NAME) errors.name = `Tên phải có từ 1 đến ${MAX_NAME} ký tự`;
    input.name = name;
  }
  if (values.enabled !== undefined) {
    if (typeof values.enabled !== 'boolean') errors.enabled = 'enabled phải là true hoặc false';
    else input.enabled = values.enabled;
  }
  for (const field of CONFIG_FIELDS) {
    const value = values[field];
    if (value === undefined) continue;
    if (typeof value === 'string') Object.assign(input.config, { [field]: value.trim() });
    else errors[field] = FORMATS[field][1];
  }
  reject(errors);
  return input;
}

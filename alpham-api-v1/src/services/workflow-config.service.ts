import { createHash } from 'node:crypto';
import type { Schemas } from '../api.ts';
import { invalidRequest, notFound } from '../errors.ts';
import type { Checker, Provider } from '../integrations/checker.ts';
import type { SlackTarget } from '../integrations/slack.ts';
import { transaction, type Db } from '../models/db.ts';
import {
  DEFAULT_WORKFLOW_ID,
  findWorkflow,
  findWorkflows,
  hasFeedback,
  insertWorkflow,
  saveApplied,
  saveWorkflow,
  type WorkflowRecord,
} from '../models/workflow.model.ts';
import type { PhaseKey } from './progress.service.ts';
import { createSecretBox } from './secret-box.ts';
import {
  CONFIG_FIELDS,
  configFromEnv,
  EMPTY,
  formatErrors,
  inherit,
  MAX_NAME,
  parseInput,
  PROVIDER_KEYS,
  reject,
  type Config,
  type Fields,
  type SnapshotSettings,
} from './workflow-fields.ts';
import { tryKeys } from './workflow-keys.ts';

type Setting = Schemas['Setting'];

const MISSING_KEY = 'Máy chủ chưa có WORKFLOW_ENCRYPTION_KEY. Chạy ./vm.sh apply rồi thử lại.';
const UNREADABLE = 'Không giải mã được cấu hình. Kiểm tra WORKFLOW_ENCRYPTION_KEY hoặc nhập lại key.';

const isDefault = ({ id }: Pick<WorkflowRecord, 'id'>): boolean => id === DEFAULT_WORKFLOW_ID;
const contextOf = (id: number): string => `workflow:${id}`;

export interface WorkflowConfigService {
  list(user: { id: number; isAdmin: boolean }): Schemas['Workflow'][];
  detail(id: number): Schemas['WorkflowDetail'];
  create(body: unknown): Promise<Schemas['WorkflowDetail']>;
  update(id: number, body: unknown): Promise<Schemas['WorkflowDetail']>;
  requireVisible(id: number, user: { id: number; isAdmin: boolean }): void;
  requireOpen(value: unknown): number;
  seed(settings: SnapshotSettings): void;
  configs(): Schemas['WorkflowConfigs'];
  recordResults(results: Schemas['WorkflowResult'][]): void;
  settings(id: number, phase: PhaseKey): Schemas['PhaseSettings'] | null;
  slackTarget(id: number | null): SlackTarget | null;
}

export interface WorkflowConfigOptions {
  db: Db;
  encryptionKey: string | null;
  slackDefaults: SlackTarget;
  checker: Checker;
  now: () => number;
}

export function createWorkflowConfigService({ db, encryptionKey, slackDefaults, checker, now }: WorkflowConfigOptions): WorkflowConfigService {
  const box = encryptionKey === null ? null : createSecretBox(encryptionKey);

  function readOwn(record: WorkflowRecord): Config | null {
    if (!box || record.config === null) return null;
    try {
      return JSON.parse(box.open(record.config, contextOf(record.id))) as Config;
    } catch {
      return null;
    }
  }

  function readEffective(record: WorkflowRecord): Config | null {
    const own = readOwn(record);
    if (!own) return null;
    if (isDefault(record)) return inherit(own, null);
    return inherit(own, readOwn(findWorkflow(db, DEFAULT_WORKFLOW_ID)!));
  }

  const revisionOf = (record: WorkflowRecord, config: Config): string =>
    createHash('sha256').update(JSON.stringify([record.enabled, CONFIG_FIELDS.map((field) => config[field])])).digest('hex').slice(0, 16);

  function view(record: WorkflowRecord): Schemas['Workflow'] {
    const { id, name, enabled, feedbackCount } = record;
    const base = { id, name, isDefault: isDefault(record), enabled, feedbackCount };
    const config = readEffective(record);
    if (!config) {
      if (!box) return { ...base, status: 'pending', error: MISSING_KEY };
      if (record.config === null) return { ...base, status: 'pending', error: null };
      return { ...base, status: 'failed', error: UNREADABLE };
    }
    if (!record.enabled) return { ...base, status: 'disabled', error: null };
    if (record.appliedRevision !== revisionOf(record, config)) return { ...base, status: 'pending', error: null };
    return { ...base, status: record.applyError ? 'failed' : 'ready', error: record.applyError };
  }

  function requireWorkflow(id: number): WorkflowRecord {
    const record = findWorkflow(db, id);
    if (!record) throw notFound();
    return record;
  }

  const detail = (id: number): Schemas['WorkflowDetail'] => {
    const record = requireWorkflow(id);
    return { workflow: view(record), config: readOwn(record) };
  };

  function conflicts(id: number | null, name: string, own: Config, effective: Config): Fields {
    const errors: Fields = {};
    if (effective.hermesBotToken === effective.feedbackBotToken) errors.hermesBotToken = 'Hermes và bot góp ý phải là hai Slack app khác nhau';
    for (const other of findWorkflows(db)) {
      if (other.id === id) continue;
      if (other.name.toLocaleLowerCase('vi') === name.toLocaleLowerCase('vi')) errors.name = 'Tên này đã được dùng';
      const theirs = readOwn(other);
      if (!theirs) continue;
      for (const field of ['channelId', 'hermesBotToken', 'hermesAppToken'] as const) {
        if (theirs[field] === own[field]) errors[field] = `Đang được dùng ở workflow "${other.name}"`;
      }
      if (theirs.feedbackBotToken === own.hermesBotToken) errors.hermesBotToken = `Đang là bot góp ý của workflow "${other.name}"`;
    }
    return errors;
  }

  async function prepare(id: number | null, name: string, previous: Config | null, own: Config): Promise<void> {
    if (!box) throw invalidRequest(MISSING_KEY);
    const base = id === DEFAULT_WORKFLOW_ID ? null : readOwn(findWorkflow(db, DEFAULT_WORKFLOW_ID)!);
    if (id !== DEFAULT_WORKFLOW_ID && !base) throw invalidRequest('Workflow mặc định chưa có cấu hình dùng được, hãy sửa workflow đó trước');
    const errors = formatErrors(own, id !== DEFAULT_WORKFLOW_ID);
    reject(errors);
    const effective = inherit(own, base)!;
    reject(conflicts(id, name, own, effective));
    reject(await tryKeys(checker, name, previous, effective));
  }

  const seal = (id: number, config: Config): string => box!.seal(JSON.stringify(config), contextOf(id));

  return {
    list: ({ id: userId, isAdmin }) =>
      findWorkflows(db)
        .filter((record) => isAdmin || record.enabled || hasFeedback(db, record.id, userId))
        .map((record) => (isAdmin ? view(record) : { ...view(record), status: null, error: null, feedbackCount: null })),

    detail,

    async create(body) {
      const input = parseInput(body);
      const own = { ...EMPTY, ...input.config };
      if (!box) throw invalidRequest(MISSING_KEY);
      if (!input.name) reject({ ...formatErrors(own, true), name: `Tên phải có từ 1 đến ${MAX_NAME} ký tự` });
      const name = input.name!;
      await prepare(null, name, null, own);
      const id = transaction(db, () => {
        reject(conflicts(null, name, own, own));
        const created = insertWorkflow(db, name, now());
        saveWorkflow(db, { id: created, name, enabled: true, config: seal(created, own) }, now());
        return created;
      });
      return detail(id);
    },

    async update(id, body) {
      const record = requireWorkflow(id);
      const input = parseInput(body);
      if (isDefault(record) && input.enabled === false) reject({ enabled: 'Không tắt được workflow mặc định' });
      const name = input.name ?? record.name;
      const changesConfig = Object.keys(input.config).length > 0;
      const own = { ...(readOwn(record) ?? EMPTY), ...input.config };
      if (changesConfig) await prepare(id, name, readEffective(record), own);
      transaction(db, () => {
        if (input.name !== undefined) {
          const taken = findWorkflows(db).some((other) => other.id !== id && other.name.toLocaleLowerCase('vi') === name.toLocaleLowerCase('vi'));
          if (taken) reject({ name: 'Tên này đã được dùng' });
        }
        const config = changesConfig ? seal(id, own) : record.config;
        saveWorkflow(db, { id, name, enabled: input.enabled ?? record.enabled, config }, now());
      });
      return detail(id);
    },

    requireVisible(id, { id: userId, isAdmin }) {
      const record = requireWorkflow(id);
      if (!isAdmin && !record.enabled && !hasFeedback(db, id, userId)) throw notFound();
    },

    requireOpen(value) {
      if (value === undefined) return DEFAULT_WORKFLOW_ID;
      const record = Number.isSafeInteger(value) ? findWorkflow(db, Number(value)) : undefined;
      if (!record?.enabled) throw invalidRequest('Loại góp ý này không còn nhận góp ý, hãy chọn loại khác');
      return record.id;
    },

    seed(settings) {
      const record = findWorkflow(db, DEFAULT_WORKFLOW_ID)!;
      if (!box || record.config !== null) return;
      const config = configFromEnv(settings);
      if (config) saveWorkflow(db, { ...record, config: seal(record.id, config) }, now());
    },

    configs: () => ({
      workflows: findWorkflows(db).flatMap((record) => {
        const config = readEffective(record);
        if (!config) return [];
        return [{ id: record.id, isDefault: isDefault(record), enabled: record.enabled, revision: revisionOf(record, config), config }];
      }),
    }),

    recordResults(results) {
      for (const { id, revision, error } of results) {
        const record = findWorkflow(db, id);
        const config = record && readEffective(record);
        if (config && revisionOf(record, config) === revision) saveApplied(db, id, revision, error);
      }
    },

    settings(id, phase) {
      const record = requireWorkflow(id);
      const config = readEffective(record);
      const syncedAt = new Date(record.updatedAt).toISOString();
      const setting = (name: string, value: string, secret = false): Setting => ({ name, value, secret });
      if (phase === 'notified' || phase === 'result') {
        if (!config) return null;
        const settings = [
          setting('SLACK_FEEDBACK_CHANNEL_ID', config.channelId),
          setting('SLACK_FEEDBACK_BOT_TOKEN', config.feedbackBotToken, true),
        ];
        return { syncedAt, settings };
      }
      if (phase !== 'fix' || !config) return null;
      const settings = [
        setting('model.provider', config.provider),
        setting('model.default', config.model),
        setting(PROVIDER_KEYS[config.provider as Provider], config.apiKey, true),
        setting('SLACK_BOT_TOKEN', config.hermesBotToken, true),
        setting('SLACK_APP_TOKEN', config.hermesAppToken, true),
        setting('SLACK_ALLOWED_USERS', config.allowedUsers),
      ];
      return { syncedAt, settings };
    },

    slackTarget(id) {
      const record = findWorkflow(db, id ?? DEFAULT_WORKFLOW_ID);
      const config = record && readEffective(record);
      if (config) return { token: config.feedbackBotToken, channel: config.channelId };
      return record && isDefault(record) ? slackDefaults : null;
    },
  };
}

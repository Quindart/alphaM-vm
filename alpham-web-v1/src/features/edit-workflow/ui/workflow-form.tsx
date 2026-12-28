import { useEffect, useId, useState, type FormEvent } from 'react';
import { createWorkflow, getWorkflow, updateWorkflow, type Workflow, type WorkflowConfig, type WorkflowInput } from '@/entities/workflow';
import { ApiError, messageOf } from '@/shared/api';
import { Disclosure } from '@/shared/ui';
import { hermesManifest } from '../lib/hermes-manifest.ts';
import { TextField } from './text-field.tsx';

interface Props {
  workflow: Workflow | null;
  only?: readonly WorkflowField[];
  onSaved(id: number): void;
  onDirtyChange(dirty: boolean): void;
}

type Values = WorkflowConfig & { name: string };
export type WorkflowField = keyof Values;

const EMPTY: Values = {
  name: '', channelId: '', hermesBotToken: '', hermesAppToken: '', feedbackBotToken: '', allowedUsers: '', provider: '', model: '', apiKey: '',
};
const SHARED = 'Để trống: dùng chung với workflow mặc định';
const FIELDS = Object.keys(EMPTY) as (keyof Values)[];

export function WorkflowForm({ workflow, only, onSaved, onDirtyChange }: Props) {
  const providerId = useId();
  const [saved, setSaved] = useState<Values | null>(workflow ? null : EMPTY);
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [original] = useState(workflow);
  const isDefault = original?.isDefault ?? false;
  const shows = (name: WorkflowField) => !only || only.includes(name);
  const dirty = saved !== null && FIELDS.some((name) => values[name] !== saved[name]);

  useEffect(() => {
    onDirtyChange(dirty);
    return () => onDirtyChange(false);
  }, [dirty, onDirtyChange]);

  useEffect(() => {
    if (!original) return;
    let active = true;
    getWorkflow(original.id).then(
      ({ workflow: { name, error }, config }) => {
        if (!active) return;
        const loaded = { ...EMPTY, ...config, name };
        setSaved(loaded);
        setValues(loaded);
        if (!config && error) setMessage(error);
      },
      (error) => active && setMessage(messageOf(error)),
    );
    return () => {
      active = false;
    };
  }, [original]);

  const set = (changes: Partial<Values>) => setValues((current) => ({ ...current, ...changes }));
  const field = (name: WorkflowField, label: string, required: boolean, placeholder?: string) => shows(name) && (
    <TextField
      label={label}
      value={values[name]}
      required={required}
      placeholder={placeholder ?? (required ? undefined : SHARED)}
      error={errors[name]}
      onChange={(value) => set({ [name]: value })}
    />
  );

  async function save(event: FormEvent) {
    event.preventDefault();
    const changes = Object.fromEntries(
      FIELDS.filter((name) => values[name] !== saved?.[name]).map((name) => [name, values[name]]),
    ) as WorkflowInput;
    if (original && Object.keys(changes).length === 0) return onSaved(original.id);
    setBusy(true);
    setErrors({});
    setMessage('');
    try {
      const { workflow: result } = await (original ? updateWorkflow(original.id, changes) : createWorkflow(changes));
      onSaved(result.id);
    } catch (error) {
      const fields = error instanceof ApiError ? error.fields : {};
      const hidden = Object.entries(fields).flatMap(([name, text]) => (shows(name as WorkflowField) ? [] : [text]));
      setErrors(fields);
      setMessage([messageOf(error), ...hidden].join('. '));
      setBusy(false);
    }
  }

  async function copyManifest() {
    try {
      await navigator.clipboard.writeText(hermesManifest(values.name));
      setNotice('Đã sao chép manifest');
    } catch {
      setNotice('Trình duyệt không cho sao chép, hãy chọn và sao chép bằng tay');
    }
  }

  return (
    <>
      {!saved && !message && <p role="status">Đang tải…</p>}
      {saved && (
        <form className="form" onSubmit={save}>
          {field('name', 'Tên', true, 'Ví dụ: Ý tưởng')}
          {field('channelId', 'Slack channel ID', true, 'C0123ABCD')}
          {field('hermesBotToken', 'Hermes bot token', true, 'xoxb-…')}
          {field('hermesAppToken', 'Hermes app token', true, 'xapp-…')}
          {!only && (
            <Disclosure title="Cách tạo Slack app Hermes cho workflow này">
              <ol>
                <li>
                  Mở{' '}
                  <a href="https://api.slack.com/apps" target="_blank" rel="noreferrer">
                    api.slack.com/apps
                  </a>
                  , chọn Create New App → From a manifest, rồi dán manifest bên dưới.
                </li>
                <li>Basic Information → App-Level Tokens: tạo token có scope connections:write. Đây là app token.</li>
                <li>Install App: cài vào workspace, lấy Bot User OAuth Token. Đây là bot token.</li>
                <li>Trong channel, gõ /invite rồi mời cả bot Hermes này và bot góp ý.</li>
              </ol>
              <pre>{hermesManifest(values.name)}</pre>
              <button type="button" className="btn" onClick={() => void copyManifest()}>
                Sao chép manifest
              </button>
              <p role="status">{notice}</p>
            </Disclosure>
          )}
          {field('feedbackBotToken', 'Token bot góp ý', isDefault)}
          {field('allowedUsers', 'ID người được ra lệnh', isDefault)}
          {shows('provider') && (
            <div>
              <label htmlFor={providerId}>Nhà cung cấp AI</label>
              <select
                id={providerId}
                value={values.provider}
                onChange={(event) => {
                  const provider = event.target.value as Values['provider'];
                  set(provider ? { provider } : { provider, model: '', apiKey: '' });
                }}
              >
                {!isDefault && <option value="">Dùng chung với workflow mặc định</option>}
                <option value="anthropic">Anthropic</option>
                <option value="openrouter">OpenRouter</option>
                <option value="openai">OpenAI</option>
              </select>
              {errors.provider && <p className="error">{errors.provider}</p>}
            </div>
          )}
          {values.provider && field('model', 'Model', true)}
          {values.provider && field('apiKey', 'API key AI', true)}
          <button className={only ? 'btn wide' : 'btn primary wide'} disabled={busy}>
            {busy ? 'Đang thử key…' : 'Thử key và lưu'}
          </button>
        </form>
      )}
      {message && <p className="error" role="alert">{message}</p>}
    </>
  );
}

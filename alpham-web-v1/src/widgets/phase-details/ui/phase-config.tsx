import { useCallback, useState } from 'react';
import { getPhaseSettings, type PhaseKey, type Workflow } from '@/entities/workflow';
import { WorkflowForm, type WorkflowField } from '@/features/edit-workflow';
import { messageOf } from '@/shared/api';
import { usePolling } from '@/shared/lib';
import { tip } from '@/shared/ui';

interface Props {
  workflow: Workflow;
  phase: PhaseKey;
  onDirtyChange(dirty: boolean): void;
  onSaved(): void;
}

const SLACK_FIELDS: readonly WorkflowField[] = ['channelId', 'feedbackBotToken'];
const EDITABLE: Partial<Record<PhaseKey, readonly WorkflowField[]>> = {
  notified: SLACK_FIELDS,
  fix: ['hermesBotToken', 'hermesAppToken', 'allowedUsers', 'provider', 'model', 'apiKey'],
  result: SLACK_FIELDS,
};

export function PhaseConfig({ workflow, phase, onDirtyChange, onSaved }: Props) {
  const load = useCallback(() => getPhaseSettings(workflow.id, phase), [workflow.id, phase]);
  const [version, setVersion] = useState(0);
  const { data, error } = usePolling(load, messageOf, version);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');
  const fields = EDITABLE[phase];

  async function copy(name: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(`Đã sao chép ${name}`);
    } catch {
      setNotice('Trình duyệt không cho sao chép, hãy chọn và sao chép bằng tay');
    }
  }

  if (editing && fields) {
    return (
      <WorkflowForm
        workflow={workflow}
        only={fields}
        onDirtyChange={onDirtyChange}
        onSaved={() => {
          onDirtyChange(false);
          setEditing(false);
          setVersion(version + 1);
          onSaved();
        }}
      />
    );
  }

  return (
    <>
      {!data && !error && <p role="status">Đang tải…</p>}
      {data && !data.syncedAt && <p role="status">Đang chờ máy ảo gửi config, thường mất khoảng 1 phút.</p>}
      {data?.syncedAt && data.settings.length === 0 && <p>Bước này không cần cấu hình.</p>}
      <ul className="settings">
        {data?.settings.map(({ name, value }) => (
          <li key={name}>
            <span>{name}</span>
            <code>{value}</code>
            <button type="button" className="btn" aria-label={`Sao chép ${name}`} onClick={() => void copy(name, value)}>
              Sao chép
            </button>
          </li>
        ))}
      </ul>
      <p role="status">{notice}</p>
      {error && <p className="error" role="alert">{error}</p>}
      {fields ? (
        <button type="button" className="btn wide" onClick={() => setEditing(true)} {...tip('Thay key hoặc model của bước này, app thử key trước khi lưu')}>
          Sửa cấu hình
        </button>
      ) : (
        <p className="hint">Dùng chung cho mọi workflow, chỉ xem.</p>
      )}
    </>
  );
}

import { useCallback, useState } from 'react';
import { getPhaseSettings, PHASE_NAMES, type PhaseKey } from '@/entities/workflow';
import { messageOf } from '@/shared/api';
import { usePolling } from '@/shared/lib';

interface Props {
  workflowId: number;
  phase: PhaseKey;
  onClose(): void;
}

export function PhaseSettingsPanel({ workflowId, phase, onClose }: Props) {
  const load = useCallback(() => getPhaseSettings(workflowId, phase), [workflowId, phase]);
  const { data, error } = usePolling(load, messageOf);
  const [result, setResult] = useState('');

  async function copy(name: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setResult(`Đã sao chép ${name}`);
    } catch {
      setResult('Trình duyệt không cho sao chép, hãy chọn và sao chép bằng tay');
    }
  }

  return (
    <section className="card secondary" aria-label={`Config: ${PHASE_NAMES[phase]}`}>
      <div className="panel-title">
        <h2>Config: {PHASE_NAMES[phase]}</h2>
        <button type="button" className="quiet" onClick={onClose}>
          Đóng
        </button>
      </div>
      {!data && !error && <p role="status">Đang tải…</p>}
      {data && !data.syncedAt && <p role="status">Đang chờ máy ảo gửi config, thường mất khoảng 1 phút.</p>}
      {data?.syncedAt && data.settings.length === 0 && <p>Phase này không cần cấu hình.</p>}
      {data && data.settings.length > 0 && (
        <dl className="settings">
          {data.settings.map(({ name, value, secret }) => (
            <div key={name}>
              <dt>
                {name}
                {secret && <span className="tag">API key</span>}
              </dt>
              <dd>
                <code>{value}</code>
                <button type="button" className="quiet" aria-label={`Sao chép ${name}`} onClick={() => void copy(name, value)}>
                  Sao chép
                </button>
              </dd>
            </div>
          ))}
        </dl>
      )}
      <p role="status">{result}</p>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}

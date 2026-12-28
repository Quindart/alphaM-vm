import { useState } from 'react';
import { updateWorkflow, type Workflow } from '@/entities/workflow';
import { messageOf } from '@/shared/api';
import { tip } from '@/shared/ui';

interface Props {
  workflow: Workflow;
  side?: 'left';
  onChanged(): void;
}

export function ToggleWorkflowButton({ workflow, side, onChanged }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function toggle() {
    setBusy(true);
    setError('');
    try {
      await updateWorkflow(workflow.id, { enabled: !workflow.enabled });
      onChanged();
    } catch (error) {
      setError(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="btn" disabled={busy} onClick={() => void toggle()} {...tip(workflow.enabled ? 'Ngừng nhận góp ý mới, giữ lại lịch sử' : 'Nhận góp ý trở lại', side)}>
        {workflow.enabled ? 'Tắt workflow' : 'Bật workflow'}
      </button>
      {error && <span className="error" role="alert">{error}</span>}
    </>
  );
}

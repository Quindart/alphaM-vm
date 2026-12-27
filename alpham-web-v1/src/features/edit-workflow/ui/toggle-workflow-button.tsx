import { useState } from 'react';
import { updateWorkflow, type Workflow } from '@/entities/workflow';
import { messageOf } from '@/shared/api';

interface Props {
  workflow: Workflow;
  onChanged(): void;
}

export function ToggleWorkflowButton({ workflow, onChanged }: Props) {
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
      <button type="button" className="quiet" disabled={busy} onClick={() => void toggle()}>
        {workflow.enabled ? 'Tắt workflow' : 'Bật workflow'}
      </button>
      {error && <span className="error" role="alert">{error}</span>}
    </>
  );
}

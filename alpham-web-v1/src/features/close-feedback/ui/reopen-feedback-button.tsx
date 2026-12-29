import { useState } from 'react';
import { updateFeedback } from '@/entities/feedback';
import { messageOf } from '@/shared/api';
import { tip } from '@/shared/ui';

interface Props {
  id: string;
  onReopened(): void;
}

export function ReopenFeedbackButton({ id, onReopened }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function reopen() {
    setBusy(true);
    setError('');
    try {
      await updateFeedback(id, { closeReason: null });
      onReopened();
    } catch (error) {
      setError(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="btn" aria-label={`Mở lại ${id}`} disabled={busy} onClick={() => void reopen()} {...tip('Đưa góp ý về đang xử lý', 'left')}>
        Mở lại
      </button>
      {error && <span className="error" role="alert">{error}</span>}
    </>
  );
}

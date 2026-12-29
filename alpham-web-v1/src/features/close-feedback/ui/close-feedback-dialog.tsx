import { useState, type FormEvent } from 'react';
import { updateFeedback } from '@/entities/feedback';
import { messageOf } from '@/shared/api';
import { useLeaveGuard } from '@/shared/lib';
import { Dialog } from '@/shared/ui';

interface Props {
  id: string;
  onCancel(): void;
  onClosed(): void;
}

export function CloseFeedbackDialog({ id, onCancel, onClosed }: Props) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const form = useLeaveGuard();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await updateFeedback(id, { closeReason: reason });
      form.setDirty(false);
      onClosed();
    } catch (error) {
      setError(messageOf(error));
      setBusy(false);
    }
  }

  return (
    <Dialog title={`Đóng góp ý ${id}`} onClose={() => form.leave(onCancel)}>
      <form className="form" onSubmit={(event) => void submit(event)}>
        <div>
          <label htmlFor="close-reason">Lý do đóng</label>
          <textarea
            id="close-reason"
            rows={4}
            maxLength={300}
            required
            aria-describedby="close-reason-note"
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              form.setDirty(event.target.value !== '');
            }}
          />
          <p className="hint" id="close-reason-note">Người gửi sẽ thấy lý do này.</p>
        </div>
        <button className="btn primary wide" disabled={busy}>
          Đóng góp ý
        </button>
        {error && <p className="error" role="alert">{error}</p>}
      </form>
    </Dialog>
  );
}

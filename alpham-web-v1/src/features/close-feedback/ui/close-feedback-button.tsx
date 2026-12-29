import { useState, type FormEvent } from 'react';
import { updateFeedback, type ManagedFeedback } from '@/entities/feedback';
import { messageOf } from '@/shared/api';
import { useLeaveGuard } from '@/shared/lib';
import { Dialog, tip } from '@/shared/ui';

interface Props {
  item: ManagedFeedback;
  onChanged(): void;
}

export function CloseFeedbackButton({ item, onChanged }: Props) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const form = useLeaveGuard();
  const { id, closure } = item.progress;

  async function save(closeReason: string | null) {
    setBusy(true);
    setError('');
    try {
      await updateFeedback(id, { closeReason });
      form.setDirty(false);
      setOpen(false);
      onChanged();
    } catch (error) {
      setError(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  function start() {
    setReason('');
    setError('');
    setOpen(true);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void save(reason);
  }

  return (
    <>
      {closure && (
        <button type="button" className="btn" aria-label={`Mở lại ${id}`} disabled={busy} onClick={() => void save(null)} {...tip('Đưa góp ý về đang xử lý', 'left')}>
          Mở lại
        </button>
      )}
      {!closure && item.closable && (
        <button type="button" className="btn" aria-label={`Đóng ${id}`} onClick={start} {...tip('Không làm góp ý này, kèm lý do', 'left')}>
          Đóng
        </button>
      )}
      {open && (
        <Dialog title={`Đóng góp ý ${id}`} onClose={() => form.leave(() => setOpen(false))}>
          <form className="form" onSubmit={submit}>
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
      )}
      {!open && error && <span className="error" role="alert">{error}</span>}
    </>
  );
}

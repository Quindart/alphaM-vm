import { useState, type FormEvent } from 'react';
import { sendFeedback } from '@/entities/feedback';
import type { Workflow } from '@/entities/workflow';
import { messageOf } from '@/shared/api';
import { Icon } from '@/shared/ui';

interface Props {
  workflows: Workflow[];
  initialId: number | undefined;
  onDirtyChange(dirty: boolean): void;
  onSent(feedbackId: string, workflowId: number | undefined): void;
}

export function FeedbackForm({ workflows, initialId, onDirtyChange, onSent }: Props) {
  const [chosen, setChosen] = useState(initialId);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const workflowId = workflows.find(({ id }) => id === chosen)?.id ?? workflows[0]?.id;
  const canChoose = workflows.length > 1;

  async function send(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    setError('');
    try {
      const { id } = await sendFeedback({ message, page: location.pathname, ...(canChoose ? { workflowId } : {}) });
      onSent(id, workflowId);
    } catch (error) {
      setError(messageOf(error));
      setSending(false);
    }
  }

  return (
    <form className="form" onSubmit={send}>
      {canChoose && (
        <div>
          <label htmlFor="workflow">Loại góp ý</label>
          <select id="workflow" value={workflowId} onChange={(event) => setChosen(Number(event.target.value))}>
            {workflows.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label htmlFor="message">Bạn gặp lỗi gì hoặc muốn cải thiện điều gì?</label>
        <textarea
          id="message"
          rows={5}
          maxLength={2000}
          required
          value={message}
          onChange={(event) => {
            setMessage(event.target.value);
            onDirtyChange(event.target.value !== '');
          }}
        />
      </div>
      <button className="btn primary wide" disabled={sending}>
        <Icon name="send" />
        Gửi góp ý
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}

import { useState, type FormEvent } from 'react';
import { sendFeedback } from '@/entities/feedback';
import type { Workflow } from '@/entities/workflow';
import { messageOf } from '@/shared/api';

interface Props {
  workflows: Workflow[];
  onSent(): void;
}

export function FeedbackForm({ workflows, onSent }: Props) {
  const [chosen, setChosen] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [result, setResult] = useState('');
  const [sending, setSending] = useState(false);

  const workflowId = workflows.find(({ id }) => id === chosen)?.id ?? workflows[0]?.id;
  const canChoose = workflows.length > 1;

  async function send(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    try {
      const body = { message, page: location.pathname, ...(canChoose ? { workflowId } : {}) };
      const { id } = await sendFeedback(body);
      setMessage('');
      setResult(`Cảm ơn bạn. Mã góp ý: ${id}`);
      onSent();
    } catch (error) {
      setResult(messageOf(error));
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="card secondary">
      <h2>Góp ý cho chúng tôi</h2>
      <form id="feedback" onSubmit={send}>
        {canChoose && (
          <>
            <label htmlFor="workflow">Loại góp ý</label>
            <select id="workflow" value={workflowId} onChange={(event) => setChosen(Number(event.target.value))}>
              {workflows.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </>
        )}
        <label htmlFor="message">Bạn gặp lỗi gì hoặc muốn cải thiện điều gì?</label>
        <textarea id="message" rows={4} maxLength={2000} required value={message} onChange={(event) => setMessage(event.target.value)} />
        <button disabled={sending}>Gửi góp ý</button>
        <p id="result" role="status">{result}</p>
      </form>
    </section>
  );
}

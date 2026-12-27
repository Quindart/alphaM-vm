import { useState, type FormEvent } from 'react';
import { api, messageOf, unwrap } from '@/shared/api';

interface Props {
  onSent(): void;
}

export function FeedbackForm({ onSent }: Props) {
  const [message, setMessage] = useState('');
  const [result, setResult] = useState('');
  const [sending, setSending] = useState(false);

  async function send(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    try {
      const body = { message, page: location.pathname };
      const { id } = await unwrap(api.POST('/api/v1/feedback', { body }));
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
        <label htmlFor="message">Bạn gặp lỗi gì hoặc muốn cải thiện điều gì?</label>
        <textarea id="message" rows={4} maxLength={2000} required value={message} onChange={(event) => setMessage(event.target.value)} />
        <button disabled={sending}>Gửi góp ý</button>
        <p id="result" role="status">{result}</p>
      </form>
    </section>
  );
}

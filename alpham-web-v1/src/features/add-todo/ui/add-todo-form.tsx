import { useState, type FormEvent } from 'react';

interface Props {
  onAdd(title: string): Promise<boolean>;
}

export function AddTodoForm({ onAdd }: Props) {
  const [title, setTitle] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (await onAdd(title)) setTitle('');
  }

  return (
    <form id="add" onSubmit={submit}>
      <label htmlFor="title">Việc mới</label>
      <div className="line">
        <input
          id="title"
          placeholder="Bạn cần làm gì?"
          maxLength={200}
          required
          autoComplete="off"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <button>Thêm</button>
      </div>
    </form>
  );
}

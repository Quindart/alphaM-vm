import { useState, type FormEvent } from 'react';

interface Props {
  title: string;
  onSave(title: string): Promise<void>;
  onCancel(): void;
}

export function EditTodoForm({ title, onSave, onCancel }: Props) {
  const [value, setValue] = useState(title);

  function submit(event: FormEvent) {
    event.preventDefault();
    void onSave(value);
  }

  return (
    <form className="line" onSubmit={submit}>
      <input
        aria-label={`Tên mới cho ${title}`}
        maxLength={200}
        required
        autoComplete="off"
        autoFocus
        onFocus={(event) => event.target.select()}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onCancel();
        }}
      />
      <button>Lưu</button>
      <button type="button" onClick={onCancel}>
        Huỷ
      </button>
    </form>
  );
}

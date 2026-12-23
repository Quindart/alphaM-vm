import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { Todo } from '@/entities/todo';
import { EditTodoForm } from '@/features/edit-todo';

interface Props {
  todo: Todo;
  onToggle(done: boolean): void;
  onRename(title: string): Promise<void>;
  onDelete(): void;
}

export function TodoRow({ todo, onToggle, onRename, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);

  function cancel() {
    // Nút Sửa phải có lại trên trang thì mới trả focus về được.
    flushSync(() => setEditing(false));
    editButton.current?.focus();
  }

  if (editing) {
    return (
      <li>
        <EditTodoForm
          title={todo.title}
          onCancel={cancel}
          onSave={async (title) => {
            await onRename(title);
            setEditing(false);
          }}
        />
      </li>
    );
  }
  return (
    <li>
      <label>
        <input type="checkbox" checked={todo.done} onChange={(event) => onToggle(event.target.checked)} />
        <span>{todo.title}</span>
      </label>
      <button type="button" ref={editButton} aria-label={`Sửa ${todo.title}`} onClick={() => setEditing(true)}>
        Sửa
      </button>
      <button type="button" aria-label={`Xoá ${todo.title}`} onClick={onDelete}>
        Xoá
      </button>
    </li>
  );
}

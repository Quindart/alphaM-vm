import { useEffect, useState } from 'react';
import { addTodo, deleteTodo, listTodos, updateTodo, type Todo } from '@/entities/todo';
import { AddTodoForm } from '@/features/add-todo';
import { messageOf } from '@/shared/api';
import { TodoRow } from './todo-row.tsx';

export function TodoList() {
  /** null: chưa tải xong lần đầu. */
  const [todos, setTodos] = useState<Todo[] | null>(null);
  const [error, setError] = useState('');

  async function reload() {
    try {
      setTodos(await listTodos());
    } catch (error) {
      setError(messageOf(error));
    }
  }

  /** Chạy một thao tác rồi luôn tải lại, để màn hình khớp với server kể cả khi thao tác lỗi. */
  async function run(action: () => Promise<unknown>): Promise<boolean> {
    setError('');
    let succeeded = true;
    try {
      await action();
    } catch (error) {
      succeeded = false;
      setError(messageOf(error));
    }
    await reload();
    return succeeded;
  }

  useEffect(() => {
    void reload();
  }, []);

  function toggle({ id }: Todo, done: boolean) {
    // Đổi ngay trên màn hình, không chờ mạng.
    setTodos((current) => current && current.map((todo) => (todo.id === id ? { ...todo, done } : todo)));
    void run(() => updateTodo(id, { done }));
  }

  return (
    <section className="card" aria-label="Danh sách việc">
      <AddTodoForm onAdd={(title) => run(() => addTodo(title))} />
      {todos === null && !error && <p role="status">Đang tải…</p>}
      <ul id="todos">
        {todos?.map((todo) => (
          <TodoRow
            key={todo.id}
            todo={todo}
            onToggle={(done) => toggle(todo, done)}
            onRename={async (title) => {
              await run(() => updateTodo(todo.id, { title }));
            }}
            onDelete={() => void run(() => deleteTodo(todo.id))}
          />
        ))}
      </ul>
      {todos?.length === 0 && <p id="empty">Chưa có việc nào.</p>}
      <p id="error" role="alert">{error}</p>
    </section>
  );
}

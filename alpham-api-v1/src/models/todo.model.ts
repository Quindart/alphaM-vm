import type { Schemas } from '../api.ts';
import type { Db } from './db.ts';

export type Todo = Schemas['Todo'];

const toTodo = (row: unknown): Todo => {
  const { id, title, done } = row as { id: number; title: string; done: number };
  return { id, title, done: done === 1 };
};

export function findTodos(db: Db, userId: number): Todo[] {
  return db.prepare('SELECT id, title, done FROM todos WHERE user_id = ? ORDER BY id').all(userId).map(toTodo);
}

export function insertTodo(db: Db, userId: number, title: string, now: number): Todo {
  return toTodo(
    db.prepare('INSERT INTO todos (user_id, title, created_at) VALUES (?, ?, ?) RETURNING id, title, done').get(userId, title, now),
  );
}

export function updateTodo(db: Db, userId: number, id: number, { title, done }: Schemas['TodoChanges']): Todo | undefined {
  const row = db
    .prepare(
      `UPDATE todos SET title = coalesce(?, title), done = coalesce(?, done)
       WHERE id = ? AND user_id = ? RETURNING id, title, done`,
    )
    .get(title ?? null, done === undefined ? null : Number(done), id, userId);
  return row && toTodo(row);
}

export function deleteTodo(db: Db, userId: number, id: number): boolean {
  return db.prepare('DELETE FROM todos WHERE id = ? AND user_id = ?').run(id, userId).changes > 0;
}

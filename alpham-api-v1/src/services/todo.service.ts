import type { Schemas } from '../api.ts';
import { invalidRequest, notFound } from '../errors.ts';
import type { Db } from '../models/db.ts';
import { deleteTodo, findTodos, insertTodo, updateTodo, type Todo } from '../models/todo.model.ts';

export interface TodoService {
  list(userId: number): Todo[];
  add(userId: number, title: string): Todo;
  update(userId: number, id: number, changes: Schemas['TodoChanges']): Todo;
  remove(userId: number, id: number): void;
}

function cleanTitle(value: string): string {
  const title = value.trim();
  if (title.length < 1 || title.length > 200) throw invalidRequest('Tên việc phải có từ 1 đến 200 ký tự');
  return title;
}

export function createTodoService(db: Db, now: () => number): TodoService {
  return {
    list: (userId) => findTodos(db, userId),
    add: (userId, title) => insertTodo(db, userId, cleanTitle(title), now()),
    update(userId, id, { title, done }) {
      const todo = updateTodo(db, userId, id, { title: title === undefined ? undefined : cleanTitle(title), done });
      if (!todo) throw notFound();
      return todo;
    },
    remove(userId, id) {
      if (!deleteTodo(db, userId, id)) throw notFound();
    },
  };
}

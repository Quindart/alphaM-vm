import { api, complete, unwrap, type Schemas } from '@/shared/api';
import type { Todo } from '../model/types.ts';

export const listTodos = (): Promise<Todo[]> => unwrap(api.GET('/api/v1/todos'));

export const addTodo = (title: string): Promise<Todo> => unwrap(api.POST('/api/v1/todos', { body: { title } }));

export const updateTodo = (id: number, changes: Schemas['TodoChanges']): Promise<Todo> =>
  unwrap(api.PATCH('/api/v1/todos/{id}', { params: { path: { id } }, body: changes }));

export const deleteTodo = (id: number): Promise<void> =>
  complete(api.DELETE('/api/v1/todos/{id}', { params: { path: { id } } }));

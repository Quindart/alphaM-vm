import type { Request } from 'express';
import type { Reply } from '../api.ts';
import { invalidRequest } from '../errors.ts';
import type { TodoService } from '../services/todo.service.ts';
import { ok } from '../views/envelope.ts';
import { parseDone, parseId, parseTitle } from './input.ts';

export function createTodoController(todos: TodoService) {
  return {
    list(_req: Request, res: Reply<'listTodos'>) {
      res.json(ok(todos.list(res.locals.user.id)));
    },

    add(req: Request, res: Reply<'addTodo'>) {
      res.status(201).json(ok(todos.add(res.locals.user.id, parseTitle(req.body?.title))));
    },

    update(req: Request, res: Reply<'updateTodo'>) {
      const { title, done } = (req.body ?? {}) as Record<string, unknown>;
      if (title === undefined && done === undefined) throw invalidRequest('Cần có title hoặc done');
      const changes = {
        title: title === undefined ? undefined : parseTitle(title),
        done: done === undefined ? undefined : parseDone(done),
      };
      res.json(ok(todos.update(res.locals.user.id, parseId(req.params.id), changes)));
    },

    remove(req: Request, res: Reply<'deleteTodo'>) {
      todos.remove(res.locals.user.id, parseId(req.params.id));
      res.status(204).end();
    },
  };
}

import type { Request } from 'express';
import type { Reply } from '../api.ts';
import { invalidRequest } from '../errors.ts';
import type { UserService } from '../services/user.service.ts';
import { ok } from '../views/envelope.ts';
import { parseId } from './input.ts';
import { noStore } from './no-store.ts';

function parseBlocked(body: unknown): boolean {
  const blocked = (body as { blocked?: unknown } | null | undefined)?.blocked;
  if (typeof blocked !== 'boolean') throw invalidRequest();
  return blocked;
}

export function createUserController(users: UserService) {
  return {
    list(_req: Request, res: Reply<'listUsers'>) {
      noStore(res).json(ok(users.list()));
    },

    update(req: Request, res: Reply<'updateUser'>) {
      noStore(res).json(ok(users.setBlocked(parseId(req.params.id), parseBlocked(req.body))));
    },
  };
}

import type { Schemas } from '../api.ts';
import { AppError, notFound } from '../errors.ts';
import { transaction, type Db } from '../models/db.ts';
import { deleteSessionsOfUser } from '../models/session.model.ts';
import { blockUser, findAccount, listAccounts, unblockUser, type AccountRecord } from '../models/user.model.ts';

export interface UserService {
  list(): Schemas['UserAccount'][];
  setBlocked(id: number, blocked: boolean): Schemas['UserAccount'];
}

export function createUserService(db: Db, isAdmin: (email: string) => boolean, now: () => number): UserService {
  const toAccount = ({ id, name, email, blockedAt, lastLoginAt, feedbackCount }: AccountRecord): Schemas['UserAccount'] => ({
    id,
    name,
    email,
    isAdmin: isAdmin(email),
    blocked: blockedAt !== null,
    lastLoginAt: new Date(lastLoginAt).toISOString(),
    feedbackCount,
  });

  const existing = (id: number): AccountRecord => {
    const account = findAccount(db, id);
    if (!account) throw notFound();
    return account;
  };

  return {
    list: () => listAccounts(db).map(toAccount),

    setBlocked(id, blocked) {
      const { email } = existing(id);
      if (blocked && isAdmin(email)) throw new AppError(409, 'ADMIN_PROTECTED', 'Không thể khoá tài khoản admin');
      if (blocked) {
        transaction(db, () => {
          blockUser(db, id, now());
          deleteSessionsOfUser(db, id);
        });
      } else {
        unblockUser(db, id);
      }
      return toAccount(existing(id));
    },
  };
}

import { api, unwrap } from '@/shared/api';
import type { UserAccount, UserUpdate } from '../model/types.ts';

export const listUsers = (): Promise<UserAccount[]> => unwrap(api.GET('/api/v1/users'));

export const updateUser = (id: number, body: UserUpdate): Promise<UserAccount> =>
  unwrap(api.PATCH('/api/v1/users/{id}', { params: { path: { id } }, body }));

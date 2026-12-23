import { api, ApiError, complete, unwrap } from '@/shared/api';
import type { User } from '../model/types.ts';

export async function getCurrentUser(): Promise<User | null> {
  try {
    return await unwrap(api.GET('/api/v1/session'));
  } catch (error) {
    if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') return null;
    throw error;
  }
}

export const deleteSession = (): Promise<void> => complete(api.DELETE('/api/v1/session'));

export const deleteAllSessions = (): Promise<void> => complete(api.DELETE('/api/v1/sessions'));

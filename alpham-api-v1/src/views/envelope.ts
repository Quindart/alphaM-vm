import type { Schemas } from '../api.ts';

export const ok = <T>(data: T): { success: true; data: T } => ({ success: true, data });

export const fail = (code: string, message: string): Schemas['ErrorEnvelope'] => ({ success: false, error: { code, message } });

import type { Response } from 'express';

export const noStore = <T extends Response>(res: T): T => res.set('Cache-Control', 'no-store');

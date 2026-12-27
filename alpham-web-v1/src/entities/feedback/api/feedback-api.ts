import { api, unwrap, type Schemas } from '@/shared/api';

export const sendFeedback = (body: Schemas['NewFeedback']): Promise<{ id: string }> => unwrap(api.POST('/api/v1/feedback', { body }));

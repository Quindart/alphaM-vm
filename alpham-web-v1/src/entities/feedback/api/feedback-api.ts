import { api, unwrap, type Schemas } from '@/shared/api';
import type { FeedbackUpdate, ManagedFeedback } from '../model/types.ts';

export const sendFeedback = (body: Schemas['NewFeedback']): Promise<{ id: string }> => unwrap(api.POST('/api/v1/feedback', { body }));

export const listFeedback = (): Promise<ManagedFeedback[]> => unwrap(api.GET('/api/v1/feedback'));

export const updateFeedback = (feedbackId: string, body: FeedbackUpdate): Promise<ManagedFeedback> =>
  unwrap(api.PATCH('/api/v1/feedback/{feedbackId}', { params: { path: { feedbackId } }, body }));

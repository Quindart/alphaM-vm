import { useState } from 'react';
import { lastStepOf, runSteps, type FeedbackProgress } from '@/entities/workflow';
import { isMotionOff } from '@/shared/lib';

export function useRun(item: FeedbackProgress | null, replay: number) {
  const [current, setCurrent] = useState<{ id: string; replay: number; reached: number } | null>(null);
  const last = item ? lastStepOf(item) : 0;

  const isCurrent = item !== null && item.id === current?.id && replay === current.replay;

  if (item && !isCurrent) setCurrent({ id: item.id, replay, reached: isMotionOff() ? last : 0 });
  if (!item && current) setCurrent(null);

  if (!item || !isCurrent || !current) return null;
  const reached = isMotionOff() ? last : Math.min(current.reached, last);
  return {
    steps: runSteps(item, reached),
    reached,
    isMoving: reached < last,
    advance: () => setCurrent({ id: item.id, replay, reached: reached + 1 }),
  };
}

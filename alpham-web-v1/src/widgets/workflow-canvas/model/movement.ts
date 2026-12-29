import type { PhaseKey, Roadmap } from '@/entities/workflow';

export interface Movement {
  id: string;
  from: PhaseKey;
  to: PhaseKey;
}

export function movedFeedback(before: Roadmap | null, after: Roadmap | null): Movement[] {
  if (!before || !after) return [];
  const phases = new Map(before.feedback.map(({ id, currentPhase }) => [id, currentPhase]));
  return after.feedback.flatMap(({ id, currentPhase: to, closure }) => {
    const from = phases.get(id);
    return !closure && from && to && from !== to ? [{ id, from, to }] : [];
  });
}

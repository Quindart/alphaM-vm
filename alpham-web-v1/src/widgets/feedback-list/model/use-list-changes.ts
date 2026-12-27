import { useEffect, useState } from 'react';
import type { Roadmap } from '@/entities/workflow';

const LINGER_MS = 2_000;

export function useListChanges(roadmap: Roadmap | null) {
  const [previous, setPrevious] = useState(roadmap);
  const [added, setAdded] = useState<ReadonlySet<string>>(new Set());
  const [justDone, setJustDone] = useState<ReadonlySet<string>>(new Set());

  if (roadmap !== previous) {
    setPrevious(roadmap);
    if (previous && roadmap) {
      const phases = new Map(previous.feedback.map(({ id, currentPhase }) => [id, currentPhase]));
      const unseen = roadmap.feedback.filter(({ id }) => !phases.has(id)).map(({ id }) => id);
      const completed = roadmap.feedback.filter(({ id, currentPhase }) => currentPhase === null && phases.get(id)).map(({ id }) => id);
      if (unseen.length > 0) setAdded(new Set([...added, ...unseen]));
      if (completed.length > 0) setJustDone(new Set([...justDone, ...completed]));
    }
  }

  useEffect(() => {
    if (justDone.size === 0) return;
    const timer = setTimeout(() => setJustDone(new Set()), LINGER_MS);
    return () => clearTimeout(timer);
  }, [justDone]);

  return { added, justDone };
}

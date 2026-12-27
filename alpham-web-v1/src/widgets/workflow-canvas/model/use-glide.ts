import { animate, type AnimationPlaybackControls } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { PHASE_KEYS, type PhaseKey } from '@/entities/workflow';
import { isMotionOff } from '@/shared/lib';
import type { Point } from './diagram.ts';

type Positions = Record<PhaseKey, Point>;

const between = (from: Positions, to: Positions, progress: number): Positions =>
  Object.fromEntries(
    PHASE_KEYS.map((key) => [
      key,
      { x: from[key].x + (to[key].x - from[key].x) * progress, y: from[key].y + (to[key].y - from[key].y) * progress },
    ]),
  ) as Positions;

export function useGlide() {
  const [positions, setPositions] = useState<Positions | null>(null);
  const controls = useRef<AnimationPlaybackControls | null>(null);

  function stop() {
    controls.current?.stop();
    controls.current = null;
    setPositions(null);
  }

  useEffect(() => () => controls.current?.stop(), []);

  return {
    positions,
    stop,
    glide(from: Positions, to: Positions) {
      stop();
      if (isMotionOff()) return;
      setPositions(from);
      controls.current = animate(0, 1, {
        type: 'spring',
        bounce: 0.15,
        visualDuration: 0.5,
        onUpdate: (progress) => setPositions(between(from, to, progress)),
        onComplete: () => setPositions(null),
      });
    },
  };
}

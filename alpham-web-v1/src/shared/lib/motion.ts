import { MotionGlobalConfig } from 'motion/react';

export const SPRING = { type: 'spring', bounce: 0.2, visualDuration: 0.35 } as const;

export function followReducedMotion(): () => void {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  const apply = () => {
    MotionGlobalConfig.skipAnimations = query.matches;
  };
  apply();
  query.addEventListener('change', apply);
  return () => query.removeEventListener('change', apply);
}

export const isMotionOff = (): boolean => MotionGlobalConfig.skipAnimations === true;

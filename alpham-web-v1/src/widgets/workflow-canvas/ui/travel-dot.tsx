import { animate } from 'motion/react';
import { useEffect, useRef } from 'react';
import { isMotionOff } from '@/shared/lib';

interface Props {
  path: string;
  duration?: number;
  onArrive(): void;
}

export function TravelDot({ path, duration = 0.7, onArrive }: Props) {
  const line = useRef<SVGPathElement>(null);
  const dot = useRef<SVGCircleElement>(null);
  const arrive = useRef(onArrive);

  useEffect(() => {
    if (isMotionOff()) return arrive.current();
    const length = line.current!.getTotalLength();
    const controls = animate(0, 1, {
      duration,
      ease: 'easeInOut',
      onUpdate(progress) {
        const { x, y } = line.current!.getPointAtLength(length * progress);
        dot.current!.setAttribute('transform', `translate(${x} ${y})`);
      },
      onComplete: () => arrive.current(),
    });
    return () => controls.stop();
  }, [duration]);

  return (
    <>
      <path ref={line} d={path} className="route" />
      <circle ref={dot} r="6" />
    </>
  );
}

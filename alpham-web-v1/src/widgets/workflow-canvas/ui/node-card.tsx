import { motion, useAnimationControls } from 'motion/react';
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { PHASES, type PhaseActivity, type PhaseKey, type RunStep } from '@/entities/workflow';
import { formatTime, SPRING } from '@/shared/lib';
import { Icon, tip } from '@/shared/ui';
import type { Point } from '../model/diagram.ts';

interface Props {
  phase: PhaseKey;
  position: Point;
  activity: PhaseActivity | null;
  step: RunStep | null;
  loaded: boolean;
  order: number;
  dragging: boolean;
  arrivals: number;
  links: number;
  selected: boolean;
  canReceive: boolean;
  onSelect(): void;
  onDragStart(event: PointerEvent): void;
  onNudge(delta: Point): void;
  onLinkStart(event: PointerEvent): void;
  onLinkToggle(): void;
  onLinkEnd(): void;
}

const STEP = 20;
const MOVES: Record<string, Point> = {
  ArrowLeft: { x: -STEP, y: 0 },
  ArrowRight: { x: STEP, y: 0 },
  ArrowUp: { x: 0, y: -STEP },
  ArrowDown: { x: 0, y: STEP },
};

export function NodeCard({ phase, position, activity, step, loaded, order, dragging, arrivals, links, selected, canReceive, ...on }: Props) {
  const { name, icon, actor, summary } = PHASES[phase];
  const controls = useAnimationControls();
  const isDone = step?.tone === 'done';
  const failed = step ? step.tone === 'failed' : (activity?.failed ?? false);
  const tone = step?.tone ?? (activity?.failed ? 'failed' : activity?.running ? 'running' : activity?.needs ? 'needs' : undefined);
  const text = step?.text ?? activity?.text;
  const known = useRef({ loaded, failed, arrivals, isDone });

  useEffect(() => {
    void controls.start({ opacity: 1, y: 0, transition: { duration: 0.32, delay: order * 0.06, ease: 'easeOut' } });
  }, [controls, order]);

  useEffect(() => {
    const before = known.current;
    known.current = { loaded, failed, arrivals, isDone };
    if (before.loaded && failed && !before.failed) void controls.start({ x: [0, -6, 6, -3, 3, 0], transition: { duration: 0.4 } });
    else if (arrivals > before.arrivals || (isDone && !before.isDone)) void controls.start({ scale: [1.05, 1], transition: { duration: 0.35 } });
  }, [controls, loaded, failed, arrivals, isDone]);

  useEffect(() => {
    void controls.start({ scale: dragging ? 1.04 : 1, transition: SPRING });
  }, [controls, dragging]);

  function nudge(event: KeyboardEvent) {
    const delta = MOVES[event.key];
    if (!delta) return;
    event.preventDefault();
    on.onNudge(delta);
  }

  return (
    <div
      role="group"
      aria-label={name}
      className="node"
      data-failed={failed}
      data-run={step?.tone}
      data-selected={selected}
      data-dragging={dragging}
      style={{ left: position.x, top: position.y }}
      onPointerUp={on.onLinkEnd}
    >
      <motion.div className="node-card" initial={{ opacity: 0, y: 14 }} animate={controls}>
        <button
          type="button"
          className="node-main"
          aria-pressed={selected}
          aria-description="Bấm để xem chi tiết. Kéo hoặc dùng phím mũi tên để di chuyển."
          onClick={on.onSelect}
          onPointerDown={on.onDragStart}
          onKeyDown={nudge}
        >
          <span className="node-top">
            <span className="node-icon">
              <Icon name={icon} />
            </span>
            <span>
              <span className="node-name">{name}</span>
              <span className="node-actor">{actor}</span>
            </span>
          </span>
          <span className="node-info">
            <span className="node-summary">{summary}</span>
            {text && (
              <motion.span key={text} className="node-activity" data-tone={tone} initial={step ? { opacity: 0, y: 4 } : false} animate={{ opacity: 1, y: 0 }}>
                {tone === 'running' && (
                  <motion.span className="live" animate={{ opacity: [1, 0.25, 1] }} transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }} />
                )}
                {text}
              </motion.span>
            )}
            {step?.at && <span className="node-time">{formatTime(step.at)}</span>}
          </span>
        </button>
        {canReceive ? (
          <button type="button" className="port in ready" aria-label={`Nối tới ${name}`} onClick={on.onLinkEnd} />
        ) : (
          <motion.span key={links} className="port in" aria-hidden="true" initial={links > 0 ? { scale: 1.7 } : false} animate={{ scale: 1 }} transition={SPRING} />
        )}
        <button
          type="button"
          className="port out"
          aria-label={`Nối từ ${name}`}
          onPointerDown={on.onLinkStart}
          onClick={on.onLinkToggle}
          {...tip('Kéo sang bước khác để nối')}
        />
      </motion.div>
    </div>
  );
}

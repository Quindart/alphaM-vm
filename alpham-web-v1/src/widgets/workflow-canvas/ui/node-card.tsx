import type { KeyboardEvent, PointerEvent } from 'react';
import { PHASES, type PhaseKey } from '@/entities/workflow';
import { Icon, tip } from '@/shared/ui';
import type { Point } from '../model/diagram.ts';

interface Props {
  phase: PhaseKey;
  position: Point;
  activity: { text: string; failed: boolean } | null;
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

export function NodeCard({ phase, position, activity, selected, canReceive, ...on }: Props) {
  const { name, icon, actor, summary } = PHASES[phase];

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
      data-failed={activity?.failed ?? false}
      data-selected={selected}
      style={{ left: position.x, top: position.y }}
      onPointerUp={on.onLinkEnd}
    >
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
          {activity && <span className="node-activity">{activity.text}</span>}
        </span>
      </button>
      {canReceive ? (
        <button type="button" className="port in ready" aria-label={`Nối tới ${name}`} onClick={on.onLinkEnd} />
      ) : (
        <span className="port in" aria-hidden="true" />
      )}
      <button
        type="button"
        className="port out"
        aria-label={`Nối từ ${name}`}
        onPointerDown={on.onLinkStart}
        onClick={on.onLinkToggle}
        {...tip('Kéo sang bước khác để nối')}
      />
    </div>
  );
}

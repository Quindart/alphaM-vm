import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { PHASE_KEYS, phaseActivity, PHASES, type PhaseKey, type Roadmap } from '@/entities/workflow';
import { IconButton, tip } from '@/shared/ui';
import {
  connect,
  curve,
  DEFAULT_DIAGRAM,
  disconnect,
  inputOf,
  isRealFlow,
  moveNode,
  outputOf,
  rejectReason,
  tidy,
  wirePath,
  type Point,
} from '../model/diagram.ts';
import { useDiagram } from '../model/use-diagram.ts';
import { NodeCard } from './node-card.tsx';

interface Props {
  workflowId: number;
  roadmap: Roadmap | null;
  selected: PhaseKey | null;
  onSelect(phase: PhaseKey): void;
}

interface Link {
  from: PhaseKey;
  end: Point | null;
}

const DRAG_THRESHOLD = 4;

export function WorkflowCanvas({ workflowId, roadmap, selected, onSelect }: Props) {
  const { diagram, canUndo, preview, commit, undo } = useDiagram(workflowId);
  const [link, setLink] = useState<Link | null>(null);
  const [notice, setNotice] = useState('');
  const board = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);
  const linked = useRef(false);

  function track(onMove: (event: PointerEvent) => void, onEnd: () => void) {
    const end = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      onEnd();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }

  function startDrag(event: ReactPointerEvent, key: PhaseKey) {
    dragged.current = false;
    if (event.button !== 0 || window.matchMedia?.('(max-width: 860px)').matches) return;
    const origin = { x: event.clientX, y: event.clientY };
    const start = diagram.positions[key];
    let next = diagram;
    track(
      ({ clientX, clientY }) => {
        const delta = { x: clientX - origin.x, y: clientY - origin.y };
        if (!dragged.current && Math.hypot(delta.x, delta.y) < DRAG_THRESHOLD) return;
        dragged.current = true;
        next = moveNode(diagram, key, { x: start.x + delta.x, y: start.y + delta.y });
        preview(next);
      },
      () => {
        if (next !== diagram) commit(next, diagram);
      },
    );
  }

  function startLink(event: ReactPointerEvent, from: PhaseKey) {
    linked.current = false;
    if (event.button !== 0) return;
    (event.target as Element).releasePointerCapture?.(event.pointerId);
    setNotice('');
    setLink({ from, end: null });
    track(
      ({ clientX, clientY }) => {
        const box = board.current!.getBoundingClientRect();
        linked.current = true;
        setLink({ from, end: { x: clientX - box.left, y: clientY - box.top } });
      },
      () => setLink(null),
    );
  }

  function finishLink(to: PhaseKey) {
    if (!link || link.from === to) return;
    const reason = rejectReason(diagram, link.from, to);
    setLink(null);
    linked.current = true;
    if (reason) setNotice(reason);
    else commit(connect(diagram, link.from, to));
  }

  function toggleLink(from: PhaseKey) {
    if (linked.current) {
      linked.current = false;
      return;
    }
    setNotice('');
    setLink(link?.from === from ? null : { from, end: null });
  }

  function change(action: () => void) {
    setNotice('');
    action();
  }

  const status = notice || (isRealFlow(diagram) ? '' : 'Dây nối đang khác luồng chạy thật');

  return (
    <section
      className="canvas"
      aria-label="Sơ đồ workflow"
      onKeyDown={(event) => {
        if (event.key === 'Escape') setLink(null);
      }}
    >
      <div className="tools" role="toolbar" aria-label="Công cụ sơ đồ">
        <IconButton icon="undo" label="Hoàn tác" hint="Hoàn tác thao tác vừa làm trên sơ đồ" side="right" disabled={!canUndo} onClick={() => change(undo)} />
        <IconButton
          icon="grid"
          label="Sắp xếp lại"
          hint="Xếp các bước về vị trí ngay ngắn, giữ nguyên dây nối"
          side="right"
          onClick={() => change(() => commit(tidy(diagram)))}
        />
        <IconButton
          icon="reset"
          label="Về mặc định"
          hint="Đưa vị trí và dây nối về đúng luồng chạy thật"
          side="right"
          onClick={() => change(() => commit(DEFAULT_DIAGRAM))}
        />
        <span role="status">{status}</span>
      </div>
      <div className="canvas-scroll">
        <div className="board" ref={board}>
          <svg className="wires" aria-hidden="true">
            {diagram.wires.map(([from, to]) => (
              <path key={`${from}-${to}`} d={wirePath(diagram.positions[from], diagram.positions[to])} />
            ))}
            {link?.end && <path className="draft" d={curve(outputOf(diagram.positions[link.from]), link.end)} />}
          </svg>
          {PHASE_KEYS.map((key) => (
            <NodeCard
              key={key}
              phase={key}
              position={diagram.positions[key]}
              activity={roadmap && phaseActivity(key, roadmap.phases.find((phase) => phase.key === key)?.count ?? 0, roadmap.feedback)}
              selected={selected === key}
              canReceive={link !== null && !rejectReason(diagram, link.from, key)}
              onSelect={() => {
                if (!dragged.current) onSelect(key);
                dragged.current = false;
              }}
              onDragStart={(event) => startDrag(event, key)}
              onNudge={({ x, y }) => {
                const position = diagram.positions[key];
                commit(moveNode(diagram, key, { x: position.x + x, y: position.y + y }));
              }}
              onLinkStart={(event) => startLink(event, key)}
              onLinkToggle={() => toggleLink(key)}
              onLinkEnd={() => finishLink(key)}
            />
          ))}
          {diagram.wires.map(([from, to]) => {
            const start = outputOf(diagram.positions[from]);
            const end = inputOf(diagram.positions[to]);
            return (
              <button
                key={`${from}-${to}`}
                type="button"
                className="cut"
                style={{ left: (start.x + end.x) / 2, top: (start.y + end.y) / 2 }}
                aria-label={`Cắt dây ${PHASES[from].name} tới ${PHASES[to].name}`}
                onClick={() => change(() => commit(disconnect(diagram, from, to)))}
                {...tip('Cắt dây nối này')}
              >
                ×
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

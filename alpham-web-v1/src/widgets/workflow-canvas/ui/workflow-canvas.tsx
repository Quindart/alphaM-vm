import { motion } from 'motion/react';
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { PHASE_KEYS, phaseActivity, PHASES, type FeedbackProgress, type PhaseKey, type Roadmap } from '@/entities/workflow';
import { IconButton, tip } from '@/shared/ui';
import {
  connect,
  curve,
  DEFAULT_DIAGRAM,
  disconnect,
  inputOf,
  isRealFlow,
  moveNode,
  type Diagram,
  outputOf,
  rejectReason,
  tidy,
  wirePath,
  type Point,
} from '../model/diagram.ts';
import { movedFeedback, type Movement } from '../model/movement.ts';
import { useDiagram } from '../model/use-diagram.ts';
import { useGlide } from '../model/use-glide.ts';
import { useRun } from '../model/use-run.ts';
import { NodeCard } from './node-card.tsx';
import { TravelDot } from './travel-dot.tsx';

interface Props {
  workflowId: number;
  roadmap: Roadmap | null;
  selected: PhaseKey | null;
  run: FeedbackProgress | null;
  replay?: number;
  onSelect(phase: PhaseKey): void;
}

interface Link {
  from: PhaseKey;
  end: Point | null;
}

const DRAG_THRESHOLD = 4;

type Counts = Partial<Record<PhaseKey, number>>;
const increase = (counts: Counts, key: PhaseKey): Counts => ({ ...counts, [key]: (counts[key] ?? 0) + 1 });

export function WorkflowCanvas({ workflowId, roadmap, selected, run: runItem, replay = 0, onSelect }: Props) {
  const { diagram, canUndo, preview, commit, undo } = useDiagram(workflowId);
  const [link, setLink] = useState<Link | null>(null);
  const [notice, setNotice] = useState('');
  const board = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);
  const linked = useRef(false);
  const shown = useRef(false);
  const latest = useRef<Roadmap | null>(null);
  const { positions: gliding, glide, stop: stopGlide } = useGlide();
  const positions = gliding ?? diagram.positions;
  const run = useRun(runItem, replay);
  const following = runItem !== null;
  const [dragging, setDragging] = useState<PhaseKey | null>(null);
  const [travels, setTravels] = useState<Movement[]>([]);
  const [arrivals, setArrivals] = useState<Counts>({});
  const [links, setLinks] = useState<Counts>({});

  useEffect(() => {
    shown.current = true;
  }, []);

  useEffect(() => {
    const moved = movedFeedback(latest.current, roadmap);
    if (roadmap) latest.current = roadmap;
    if (moved.length > 0 && !following) setTravels((items) => [...items, ...moved]);
  }, [roadmap, following]);

  function finishTravel(movement: Movement) {
    setTravels((items) => items.filter((item) => item !== movement));
    setArrivals((counts) => increase(counts, movement.to));
  }

  function rearrange(next: Diagram) {
    glide(positions, next.positions);
    commit(next);
  }

  function undoStep() {
    const previous = undo();
    if (previous) glide(positions, previous.positions);
  }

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
    stopGlide();
    if (event.button !== 0 || window.matchMedia?.('(max-width: 860px)').matches) return;
    const origin = { x: event.clientX, y: event.clientY };
    const start = diagram.positions[key];
    let next = diagram;
    track(
      ({ clientX, clientY }) => {
        const delta = { x: clientX - origin.x, y: clientY - origin.y };
        if (!dragged.current && Math.hypot(delta.x, delta.y) < DRAG_THRESHOLD) return;
        if (!dragged.current) setDragging(key);
        dragged.current = true;
        next = moveNode(diagram, key, { x: start.x + delta.x, y: start.y + delta.y });
        preview(next);
      },
      () => {
        setDragging(null);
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
    else {
      commit(connect(diagram, link.from, to));
      setLinks((counts) => increase(counts, to));
    }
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
        <IconButton icon="undo" label="Hoàn tác" hint="Hoàn tác thao tác vừa làm trên sơ đồ" side="right" disabled={!canUndo} onClick={() => change(undoStep)} />
        <IconButton
          icon="grid"
          label="Sắp xếp lại"
          hint="Xếp các bước về vị trí ngay ngắn, giữ nguyên dây nối"
          side="right"
          onClick={() => change(() => rearrange(tidy(diagram)))}
        />
        <IconButton
          icon="reset"
          label="Về mặc định"
          hint="Đưa vị trí và dây nối về đúng luồng chạy thật"
          side="right"
          onClick={() => change(() => rearrange(DEFAULT_DIAGRAM))}
        />
        <span role="status">{status}</span>
      </div>
      <div className="canvas-scroll">
        <div className="board" ref={board}>
          <svg className="wires" data-dimmed={run !== null} aria-hidden="true">
            {diagram.wires.map(([from, to], index) => (
              <motion.path
                key={`${from}-${to}`}
                d={wirePath(positions[from], positions[to])}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.45, delay: shown.current ? 0 : 0.12 + index * 0.06, ease: 'easeInOut' }}
              />
            ))}
            {run &&
              PHASE_KEYS.slice(0, run.reached).map((from, index) => (
                <motion.path
                  key={`${runItem?.id}-${from}`}
                  className="passed"
                  d={wirePath(positions[from], positions[PHASE_KEYS[index + 1]!])}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.25 }}
                />
              ))}
            {run?.isMoving && (
              <TravelDot
                key={`${runItem?.id}-${run.reached}`}
                duration={0.35}
                path={wirePath(positions[PHASE_KEYS[run.reached]!], positions[PHASE_KEYS[run.reached + 1]!])}
                onArrive={run.advance}
              />
            )}
            {!run && travels.map((movement) => (
              <TravelDot
                key={`${movement.id}-${movement.to}`}
                path={wirePath(positions[movement.from], positions[movement.to])}
                onArrive={() => finishTravel(movement)}
              />
            ))}
            {link?.end && <path className="draft" d={curve(outputOf(diagram.positions[link.from]), link.end)} />}
          </svg>
          {PHASE_KEYS.map((key, order) => (
            <NodeCard
              key={key}
              phase={key}
              position={positions[key]}
              order={order}
              loaded={roadmap !== null}
              dragging={dragging === key}
              arrivals={arrivals[key] ?? 0}
              links={links[key] ?? 0}
              activity={roadmap && phaseActivity(key, roadmap.phases.find((phase) => phase.key === key)?.count ?? 0, roadmap.feedback)}
              step={run?.steps[order] ?? null}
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
            const start = outputOf(positions[from]);
            const end = inputOf(positions[to]);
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

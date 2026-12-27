import { PHASE_KEYS, type PhaseKey } from '@/entities/workflow';

export interface Point {
  x: number;
  y: number;
}

export type Wire = readonly [PhaseKey, PhaseKey];

export interface Diagram {
  positions: Record<PhaseKey, Point>;
  wires: Wire[];
}

export const BOARD = { width: 1070, height: 500 };
const NODE = { width: 208, height: 150, portY: 38 };
const GRID = 10;

export const DEFAULT_DIAGRAM: Diagram = {
  positions: {
    received: { x: 20, y: 70 },
    notified: { x: 280, y: 70 },
    fix: { x: 540, y: 70 },
    checks: { x: 800, y: 70 },
    review: { x: 150, y: 320 },
    deploy: { x: 410, y: 320 },
    result: { x: 670, y: 320 },
  },
  wires: PHASE_KEYS.slice(1).map((key, index) => [PHASE_KEYS[index]!, key] as const),
};

const snap = (value: number, limit: number): number =>
  Math.min(Math.max(0, Math.round(value / GRID) * GRID), Math.floor(limit / GRID) * GRID);

const sameWire = ([from, to]: Wire, [otherFrom, otherTo]: Wire): boolean => from === otherFrom && to === otherTo;
const hasWire = (wires: Wire[], wire: Wire): boolean => wires.some((item) => sameWire(item, wire));

export const moveNode = (diagram: Diagram, key: PhaseKey, { x, y }: Point): Diagram => ({
  ...diagram,
  positions: {
    ...diagram.positions,
    [key]: { x: snap(x, BOARD.width - NODE.width), y: snap(y, BOARD.height - NODE.height) },
  },
});

export const connect = (diagram: Diagram, from: PhaseKey, to: PhaseKey): Diagram => ({ ...diagram, wires: [...diagram.wires, [from, to]] });

export const disconnect = (diagram: Diagram, from: PhaseKey, to: PhaseKey): Diagram => ({
  ...diagram,
  wires: diagram.wires.filter((wire) => !sameWire(wire, [from, to])),
});

export const tidy = (diagram: Diagram): Diagram => ({ ...diagram, positions: DEFAULT_DIAGRAM.positions });

export const isRealFlow = ({ wires }: Diagram): boolean =>
  wires.length === DEFAULT_DIAGRAM.wires.length && DEFAULT_DIAGRAM.wires.every((wire) => hasWire(wires, wire));

export function rejectReason({ wires }: Diagram, from: PhaseKey, to: PhaseKey): string | undefined {
  if (from === to) return 'Không nối một bước vào chính nó';
  if (hasWire(wires, [from, to])) return 'Hai bước này đã nối';
  return undefined;
}

export const outputOf = ({ x, y }: Point): Point => ({ x: x + NODE.width, y: y + NODE.portY });
export const inputOf = ({ x, y }: Point): Point => ({ x, y: y + NODE.portY });

export function curve(from: Point, to: Point): string {
  if (to.x >= from.x) {
    const bend = Math.max(30, (to.x - from.x) / 2);
    return `M${from.x} ${from.y}C${from.x + bend} ${from.y} ${to.x - bend} ${to.y} ${to.x} ${to.y}`;
  }
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  return `M${from.x} ${from.y}C${from.x + 70} ${from.y} ${from.x + 70} ${middle.y} ${middle.x} ${middle.y}S${to.x - 70} ${to.y} ${to.x} ${to.y}`;
}

export const wirePath = (from: Point, to: Point): string => curve(outputOf(from), inputOf(to));

const isKey = (value: unknown): value is PhaseKey => PHASE_KEYS.some((key) => key === value);
const isWithin = (value: unknown, limit: number): boolean => typeof value === 'number' && value >= 0 && value <= limit;

function isDiagram(value: unknown): value is Diagram {
  const { positions, wires } = (value ?? {}) as { positions?: Partial<Record<PhaseKey, Partial<Point>>>; wires?: unknown };
  return (
    PHASE_KEYS.every((key) => isWithin(positions?.[key]?.x, BOARD.width) && isWithin(positions?.[key]?.y, BOARD.height)) &&
    Array.isArray(wires) &&
    wires.every((wire) => Array.isArray(wire) && wire.length === 2 && wire.every(isKey))
  );
}

export function parseDiagram(text: string | null): Diagram {
  try {
    const value: unknown = JSON.parse(text ?? 'null');
    return isDiagram(value) ? value : DEFAULT_DIAGRAM;
  } catch {
    return DEFAULT_DIAGRAM;
  }
}

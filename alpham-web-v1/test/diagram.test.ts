import { expect, test } from 'vitest';
import {
  BOARD, DEFAULT_DIAGRAM, connect, disconnect, isRealFlow, moveNode, parseDiagram, rejectReason, tidy, wirePath,
} from '@/widgets/workflow-canvas/model/diagram.ts';

test('mặc định có 7 bước nối đúng luồng thật', () => {
  expect(Object.keys(DEFAULT_DIAGRAM.positions)).toHaveLength(7);
  expect(DEFAULT_DIAGRAM.wires).toEqual([
    ['received', 'notified'], ['notified', 'fix'], ['fix', 'checks'], ['checks', 'review'], ['review', 'deploy'], ['deploy', 'result'],
  ]);
  expect(isRealFlow(DEFAULT_DIAGRAM)).toBe(true);
});

test('nối và cắt dây, biết khi khác luồng thật', () => {
  const added = connect(DEFAULT_DIAGRAM, 'fix', 'review');
  expect(added.wires).toHaveLength(7);
  expect(isRealFlow(added)).toBe(false);
  expect(isRealFlow(disconnect(added, 'fix', 'review'))).toBe(true);
  expect(isRealFlow({ ...DEFAULT_DIAGRAM, wires: [...DEFAULT_DIAGRAM.wires].reverse() })).toBe(true);
  expect(DEFAULT_DIAGRAM.wires).toHaveLength(6);
});

test('từ chối nối vào chính nó và nối trùng', () => {
  expect(rejectReason(DEFAULT_DIAGRAM, 'fix', 'fix')).toMatch(/chính nó/);
  expect(rejectReason(DEFAULT_DIAGRAM, 'received', 'notified')).toMatch(/đã nối/);
  expect(rejectReason(DEFAULT_DIAGRAM, 'notified', 'received')).toBeUndefined();
});

test('di chuyển theo lưới và dừng ở mép khung', () => {
  expect(moveNode(DEFAULT_DIAGRAM, 'fix', { x: 213, y: 98 }).positions.fix).toEqual({ x: 210, y: 100 });
  expect(moveNode(DEFAULT_DIAGRAM, 'fix', { x: -50, y: -9 }).positions.fix).toEqual({ x: 0, y: 0 });
  const far = moveNode(DEFAULT_DIAGRAM, 'fix', { x: 9999, y: 9999 }).positions.fix;
  expect(far.x).toBeLessThan(BOARD.width);
  expect(far.y).toBeLessThan(BOARD.height);
});

test('sắp xếp lại giữ nguyên dây nối', () => {
  const changed = connect(moveNode(DEFAULT_DIAGRAM, 'fix', { x: 0, y: 0 }), 'fix', 'review');
  expect(tidy(changed)).toEqual({ positions: DEFAULT_DIAGRAM.positions, wires: changed.wires });
});

test('đọc lại sơ đồ đã lưu, dữ liệu hỏng thì dùng mặc định', () => {
  const saved = connect(DEFAULT_DIAGRAM, 'fix', 'review');
  expect(parseDiagram(JSON.stringify(saved))).toEqual(saved);
  const broken = [
    null, 'rác', '{}', '[]', JSON.stringify({ ...saved, wires: [['fix', 'khac']] }), JSON.stringify({ ...saved, positions: { fix: { x: 1, y: 1 } } }),
    JSON.stringify({ ...saved, positions: { ...saved.positions, fix: { x: 'a', y: 1 } } }), JSON.stringify({ ...saved, positions: { ...saved.positions, fix: { x: 99999, y: 1 } } }),
  ];
  for (const text of broken) expect(parseDiagram(text)).toEqual(DEFAULT_DIAGRAM);
});

test('dây nối ngược vòng xuống giữa hai hàng', () => {
  expect(wirePath({ x: 0, y: 0 }, { x: 300, y: 0 })).toMatch(/^M208 38C/);
  expect(wirePath({ x: 800, y: 70 }, { x: 150, y: 320 })).toContain('S');
});

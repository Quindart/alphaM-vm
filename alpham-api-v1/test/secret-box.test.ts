import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSecretBox } from '../src/services/secret-box.ts';

const box = createSecretBox('ab'.repeat(32));

test('mã hoá rồi giải mã, mỗi lần cho kết quả khác nhau', () => {
  const sealed = box.seal('xoxb-that', 'workflow:1');
  assert.doesNotMatch(sealed, /xoxb/);
  assert.notEqual(sealed, box.seal('xoxb-that', 'workflow:1'));
  assert.equal(box.open(sealed, 'workflow:1'), 'xoxb-that');
});

test('từ chối khi sai khoá, sai workflow hoặc dữ liệu bị sửa', () => {
  const sealed = box.seal('xoxb-that', 'workflow:1');
  const changed = sealed.slice(0, -4) + (sealed.endsWith('AAAA') ? 'BBBB' : 'AAAA');
  assert.throws(() => createSecretBox('cd'.repeat(32)).open(sealed, 'workflow:1'));
  assert.throws(() => box.open(sealed, 'workflow:2'));
  assert.throws(() => box.open(changed, 'workflow:1'));
  assert.throws(() => box.open('rác', 'workflow:1'));
});

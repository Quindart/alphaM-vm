import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadConfig } from '../src/config.ts';

const valid = {
  DATABASE_PATH: ':memory:',
  SLACK_FEEDBACK_BOT_TOKEN: 'bot-secret',
  SLACK_FEEDBACK_CHANNEL_ID: 'C1',
  PUBLIC_BASE_URL: 'https://todo.example.com/',
  GOOGLE_CLIENT_ID: 'client',
  GOOGLE_CLIENT_SECRET: 'google-secret',
  INTERNAL_HERMES_TOKEN: 'hermes-secret',
  INTERNAL_DEPLOYER_TOKEN: 'deployer-secret',
};

test('đọc cấu hình và dùng giá trị mặc định', () => {
  const config = loadConfig(valid);
  assert.equal(config.port, 3000);
  assert.equal(config.slackApiUrl, 'https://slack.com/api');
  assert.equal(config.releaseFile, 'release.json');
  assert.equal(config.googleIssuerUrl, 'https://accounts.google.com');
  assert.equal(config.publicBaseUrl, 'https://todo.example.com');
});

test('nêu tên mọi biến thiếu nhưng không in giá trị', () => {
  assert.throws(
    () => loadConfig({ ...valid, DATABASE_PATH: '', SLACK_FEEDBACK_CHANNEL_ID: undefined }),
    (error: Error) => {
      assert.match(error.message, /DATABASE_PATH, SLACK_FEEDBACK_CHANNEL_ID/);
      assert.doesNotMatch(error.message, /secret/);
      return true;
    },
  );
});

test('từ chối hai token nội bộ giống nhau và địa chỉ, PORT sai', () => {
  assert.throws(() => loadConfig({ ...valid, INTERNAL_DEPLOYER_TOKEN: 'hermes-secret' }), /phải khác nhau/);
  assert.throws(() => loadConfig({ ...valid, PORT: 'abc' }), /PORT/);
  for (const PUBLIC_BASE_URL of ['todo.example.com', 'ftp://x', 'https://x/app']) {
    assert.throws(() => loadConfig({ ...valid, PUBLIC_BASE_URL }), /PUBLIC_BASE_URL/);
  }
});

test('khoá mã hoá không bắt buộc, sai dạng thì báo mà không in giá trị', () => {
  assert.equal(loadConfig(valid).encryptionKey, null);
  assert.equal(loadConfig({ ...valid, WORKFLOW_ENCRYPTION_KEY: 'AB'.repeat(32) }).encryptionKey, 'AB'.repeat(32));
  assert.throws(
    () => loadConfig({ ...valid, WORKFLOW_ENCRYPTION_KEY: 'ngan-secret' }),
    (error: Error) => /WORKFLOW_ENCRYPTION_KEY/.test(error.message) && !/secret/.test(error.message),
  );
});

test('đọc danh sách admin, không bắt buộc', () => {
  assert.deepEqual(loadConfig(valid).adminEmails, []);
  assert.deepEqual(loadConfig({ ...valid, ADMIN_EMAILS: ' An@Example.com, ,binh@example.com ' }).adminEmails, [
    'an@example.com', 'binh@example.com',
  ]);
});

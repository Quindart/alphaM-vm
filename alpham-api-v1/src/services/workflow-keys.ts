import type { Checker, CheckResult, Provider } from '../integrations/checker.ts';
import { AI_FIELDS, type Config, type Fields } from './workflow-fields.ts';

const UNREACHABLE = 'Không kết nối được để thử key, hãy thử lại';

export async function tryKeys(checker: Checker, name: string, previous: Config | null, next: Config): Promise<Fields> {
  const errors: Fields = {};
  const changed = (...fields: (keyof Config)[]) => fields.some((field) => previous?.[field] !== next[field]);
  const note = (field: keyof Config, result: CheckResult, invite: string) => {
    if (result === 'ok') return;
    if (result === 'unreachable') errors[field] ??= UNREACHABLE;
    else if (result === 'not_in_channel') errors.channelId ??= `Không thấy channel, hoặc ${invite} chưa được mời vào. Gõ /invite trong channel đó`;
    else if (result === 'not_found' && field !== 'model') errors.channelId ??= 'Channel đã bị lưu trữ';
    else errors[field] ??= field === 'model' ? 'Nhà cung cấp không có model này' : 'Key bị từ chối hoặc thiếu quyền';
  };
  const checks: Promise<void>[] = [];
  if (changed('hermesBotToken', 'channelId')) {
    checks.push(checker.channel(next.hermesBotToken, next.channelId).then((result) => note('hermesBotToken', result, 'bot Hermes')));
  }
  if (changed('hermesAppToken')) checks.push(checker.appToken(next.hermesAppToken).then((result) => note('hermesAppToken', result, '')));
  if (changed('feedbackBotToken')) {
    checks.push(checker.botToken(next.feedbackBotToken).then((result) => note('feedbackBotToken', result, '')));
  }
  if (changed(...AI_FIELDS)) {
    checks.push(
      checker
        .ai(next.provider as Provider, next.model, next.apiKey)
        .then((result) => note(result === 'not_found' ? 'model' : 'apiKey', result, '')),
    );
  }
  await Promise.all(checks);
  if (Object.keys(errors).length === 0 && changed('feedbackBotToken', 'channelId')) {
    const text = `Đã kết nối workflow "${name.replace(/[<>&]/g, '')}". Góp ý mới sẽ hiện ở kênh này.`;
    note('feedbackBotToken', await checker.greet(next.feedbackBotToken, next.channelId, text), 'bot góp ý');
  }
  return errors;
}

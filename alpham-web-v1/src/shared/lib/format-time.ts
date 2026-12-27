const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const formatTime = (value: string): string => new Date(value).toLocaleString('vi-VN');

export function formatAgo(value: string, now = Date.now()): string {
  const age = now - new Date(value).getTime();
  if (age < MINUTE) return 'vừa xong';
  if (age < HOUR) return `${Math.floor(age / MINUTE)} phút trước`;
  if (age < DAY) return `${Math.floor(age / HOUR)} giờ trước`;
  if (age < 7 * DAY) return `${Math.floor(age / DAY)} ngày trước`;
  return new Date(value).toLocaleDateString('vi-VN');
}

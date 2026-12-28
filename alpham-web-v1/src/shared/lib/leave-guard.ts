import { useCallback, useEffect, useState } from 'react';

const LEAVE_QUESTION = 'Bạn có thay đổi chưa lưu. Bỏ thay đổi?';
const dirtyForms = new Set<object>();

export const confirmLeave = (): boolean => dirtyForms.size === 0 || window.confirm(LEAVE_QUESTION);

export function useLeaveGuard() {
  const [form] = useState(() => ({}));
  const setDirty = useCallback(
    (value: boolean) => {
      if (value) dirtyForms.add(form);
      else dirtyForms.delete(form);
    },
    [form],
  );
  useEffect(() => () => setDirty(false), [setDirty]);
  const leave = (action: () => void) => {
    if (dirtyForms.has(form) && !window.confirm(LEAVE_QUESTION)) return;
    setDirty(false);
    action();
  };
  return { setDirty, leave };
}

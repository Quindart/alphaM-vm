import { useCallback, useEffect, useState } from 'react';

const LEAVE_QUESTION = 'Bạn có thay đổi chưa lưu. Bỏ thay đổi?';
const dirtyForms = new Set<object>();

const blockUnload = (event: Event) => event.preventDefault();

export const confirmLeave = (): boolean => dirtyForms.size === 0 || window.confirm(LEAVE_QUESTION);

export function useLeaveGuard() {
  const [form] = useState(() => ({}));
  const setDirty = useCallback(
    (value: boolean) => {
      if (value) dirtyForms.add(form);
      else dirtyForms.delete(form);
      if (dirtyForms.size > 0) window.addEventListener('beforeunload', blockUnload);
      else window.removeEventListener('beforeunload', blockUnload);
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

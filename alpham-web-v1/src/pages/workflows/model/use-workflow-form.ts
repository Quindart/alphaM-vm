import { useEffect, useRef } from 'react';
import { useLeaveGuard } from '@/shared/lib';

export function useWorkflowForm(onDone: (id: number) => void) {
  const { setDirty } = useLeaveGuard();
  const open = useRef(false);

  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  return {
    onDirtyChange: setDirty,
    onSaved(id: number) {
      if (!open.current) return;
      setDirty(false);
      onDone(id);
    },
  };
}

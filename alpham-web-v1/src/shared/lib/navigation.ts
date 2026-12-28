import { useEffect, useState } from 'react';
import { confirmLeave } from './leave-guard.ts';

const listeners = new Set<() => void>();
let current = 0;
let restoring = false;

const indexOfEntry = (): number => (history.state as { index?: number } | null)?.index ?? 0;

function notify() {
  current = indexOfEntry();
  listeners.forEach((listener) => listener());
}

function onPopState() {
  if (restoring) {
    restoring = false;
    return;
  }
  const target = indexOfEntry();
  if (target !== current && !confirmLeave()) {
    restoring = true;
    history.go(current - target);
    return;
  }
  notify();
}

export function navigate(path: string): void {
  if (path === location.pathname || !confirmLeave()) return;
  history.pushState({ index: indexOfEntry() + 1 }, '', path);
  notify();
  window.scrollTo(0, 0);
}

export function usePath(): string {
  const [path, setPath] = useState(() => location.pathname);

  useEffect(() => {
    const listener = () => setPath(location.pathname);
    if (listeners.size === 0) {
      current = indexOfEntry();
      window.addEventListener('popstate', onPopState);
    }
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener('popstate', onPopState);
    };
  }, []);

  return path;
}

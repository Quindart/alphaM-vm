import { useEffect, useState } from 'react';
import { confirmLeave } from './leave-guard.ts';

const SETTLE_MS = 100;
const listeners = new Set<() => void>();
let shown = { index: 0, path: '' };
let settling: ReturnType<typeof setTimeout> | undefined;

function entryIndex(fallback: number): number {
  const state = history.state as { index?: number } | null;
  if (state?.index !== undefined) return state.index;
  history.replaceState({ ...state, index: fallback }, '');
  return fallback;
}

function notify() {
  shown = { index: entryIndex(shown.index + 1), path: location.pathname };
  listeners.forEach((listener) => listener());
}

function returnToShown() {
  clearTimeout(settling);
  settling = undefined;
  const offset = shown.index - entryIndex(shown.index + 1);
  if (offset === 0) return;
  history.go(offset);
  settling = setTimeout(returnToShown, SETTLE_MS);
}

function onPopState() {
  if (settling !== undefined) {
    if (entryIndex(shown.index + 1) === shown.index) returnToShown();
    return;
  }
  if (location.pathname !== shown.path && !confirmLeave()) return returnToShown();
  notify();
}

export function navigate(path: string): void {
  if (path === location.pathname || !confirmLeave()) return;
  history.pushState({ index: entryIndex(shown.index) + 1 }, '', path);
  notify();
  window.scrollTo(0, 0);
}

export function usePath(): string {
  const [path, setPath] = useState(() => location.pathname);

  useEffect(() => {
    const listener = () => setPath(location.pathname);
    if (listeners.size === 0) {
      shown = { index: entryIndex(0), path: location.pathname };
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

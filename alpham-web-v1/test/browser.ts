import { followReducedMotion } from '@/shared/lib';

HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false;
};

window.scrollTo = () => {};

let reduced = true;
const listeners = new Set<() => void>();

window.matchMedia = ((query: string) => ({
  get matches() {
    return query.includes('prefers-reduced-motion') && reduced;
  },
  addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
  removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
})) as unknown as typeof window.matchMedia;

export function setReducedMotion(value: boolean): void {
  reduced = value;
  listeners.forEach((listener) => listener());
}

followReducedMotion();

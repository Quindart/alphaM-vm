import { useLayoutEffect, type RefObject } from 'react';

export function useReturnFocus(container: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const element = container.current;
    const opener = document.activeElement;
    return () => {
      if (element?.contains(document.activeElement) && opener instanceof HTMLElement) opener.focus();
    };
  }, [container]);
}

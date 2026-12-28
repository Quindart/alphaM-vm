import type { ComponentProps } from 'react';
import { navigate } from '../lib/index.ts';

type Props = ComponentProps<'a'> & { href: string };

export function Link({ href, onClick, ...props }: Props) {
  return (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
        if (event.defaultPrevented || event.button !== 0 || modified || (props.target && props.target !== '_self')) return;
        event.preventDefault();
        navigate(href);
      }}
    />
  );
}

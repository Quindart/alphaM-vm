import { useState, type ReactNode } from 'react';

interface Props {
  title: string;
  children: ReactNode;
}

export function Disclosure({ title, children }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <div className="disclosure">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {title}
      </button>
      {open && <div>{children}</div>}
    </div>
  );
}

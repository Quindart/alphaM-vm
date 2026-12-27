import type { ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

export function PageHeader({ children }: Props) {
  return (
    <header>
      <h1>AlphaM VM</h1>
      {children}
    </header>
  );
}

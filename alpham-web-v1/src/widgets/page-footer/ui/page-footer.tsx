import type { ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

export function PageFooter({ children }: Props) {
  return (
    <footer>
      <div className="wrap">
        <span>AlphaM VM · Việc cần làm</span>
        {children}
      </div>
    </footer>
  );
}

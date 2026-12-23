import type { ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

export function PageHeader({ children }: Props) {
  return (
    <header>
      <div className="wrap">
        <h1>Việc cần làm</h1>
        <p>Ghi lại, làm xong, đánh dấu.</p>
        {children}
      </div>
    </header>
  );
}

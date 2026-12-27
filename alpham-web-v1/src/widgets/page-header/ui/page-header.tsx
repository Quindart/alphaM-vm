import type { ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

export function PageHeader({ children }: Props) {
  return (
    <header>
      <div className="wrap">
        <h1>Workflow góp ý</h1>
        <p>Theo dõi góp ý từ lúc gửi đến lúc deploy.</p>
        {children}
      </div>
    </header>
  );
}

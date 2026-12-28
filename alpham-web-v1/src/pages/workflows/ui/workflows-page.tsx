import { useState } from 'react';
import { listWorkflows } from '@/entities/workflow';
import { messageOf } from '@/shared/api';
import { navigate, usePolling } from '@/shared/lib';
import { WorkflowList } from '@/widgets/workflow-list';
import { WorkflowPage, type SessionProps } from './workflow-page.tsx';

interface Props extends SessionProps {
  onChoose(id: number): void;
}

export function WorkflowsPage({ onChoose, ...session }: Props) {
  const [version, setVersion] = useState(0);
  const { data: workflows, error } = usePolling(listWorkflows, messageOf, version);

  return (
    <WorkflowPage {...session}>
      <h2>Quản lý workflow</h2>
      {workflows ? (
        <WorkflowList
          workflows={workflows}
          onOpen={(id) => {
            onChoose(id);
            navigate('/');
          }}
          onChanged={() => setVersion((count) => count + 1)}
        />
      ) : (
        <p className={error ? 'notice error' : 'notice'} role={error ? 'alert' : 'status'}>{error || 'Đang tải…'}</p>
      )}
    </WorkflowPage>
  );
}

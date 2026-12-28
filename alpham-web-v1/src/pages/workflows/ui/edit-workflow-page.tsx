import { useState, type ReactNode } from 'react';
import { listWorkflows } from '@/entities/workflow';
import { ToggleWorkflowButton, WorkflowForm } from '@/features/edit-workflow';
import { messageOf } from '@/shared/api';
import { navigate, usePolling } from '@/shared/lib';
import { Link } from '@/shared/ui';
import { useWorkflowForm } from '../model/use-workflow-form.ts';
import { WorkflowPage, type SessionProps } from './workflow-page.tsx';

interface Props extends SessionProps {
  id: number;
  notFound: ReactNode;
}

export function EditWorkflowPage({ id, notFound, ...session }: Props) {
  const [version, setVersion] = useState(0);
  const { data: workflows, error } = usePolling(listWorkflows, messageOf, version);
  const workflow = workflows?.find((item) => item.id === id);
  const form = useWorkflowForm(() => navigate('/workflows'));

  if (workflows && !workflow) return notFound;
  return (
    <WorkflowPage {...session} narrow>
      <Link href="/workflows">Danh sách workflow</Link>
      {workflow ? (
        <>
          <h2>{`Cài đặt: ${workflow.name}`}</h2>
          <WorkflowForm workflow={workflow} {...form} />
          {!workflow.isDefault && (
            <div className="danger">
              <ToggleWorkflowButton workflow={workflow} onChanged={() => setVersion((count) => count + 1)} />
            </div>
          )}
        </>
      ) : (
        <p className={error ? 'notice error' : 'notice'} role={error ? 'alert' : 'status'}>{error || 'Đang tải…'}</p>
      )}
    </WorkflowPage>
  );
}

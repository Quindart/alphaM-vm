import { WorkflowForm } from '@/features/edit-workflow';
import { navigate } from '@/shared/lib';
import { Link } from '@/shared/ui';
import { useWorkflowForm } from '../model/use-workflow-form.ts';
import { WorkflowPage, type SessionProps } from './workflow-page.tsx';

interface Props extends SessionProps {
  onChoose(id: number): void;
}

export function NewWorkflowPage({ onChoose, ...session }: Props) {
  const form = useWorkflowForm((id) => {
    onChoose(id);
    navigate('/');
  });

  return (
    <WorkflowPage {...session} narrow>
      <Link href="/workflows">Danh sách workflow</Link>
      <h2>Tạo workflow</h2>
      <WorkflowForm workflow={null} {...form} />
    </WorkflowPage>
  );
}

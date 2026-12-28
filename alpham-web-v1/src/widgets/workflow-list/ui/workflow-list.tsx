import { WORKFLOW_STATUS_NAMES, type Tone, type Workflow } from '@/entities/workflow';
import { ToggleWorkflowButton } from '@/features/edit-workflow';
import { Icon, Link, tip } from '@/shared/ui';

interface Props {
  workflows: Workflow[];
  onOpen(id: number): void;
  onChanged(): void;
}

const STATUS_TONES: Record<NonNullable<Workflow['status']>, Tone> = {
  pending: 'needs',
  ready: 'done',
  failed: 'failed',
  disabled: 'waiting',
};

export function WorkflowList({ workflows, onOpen, onChanged }: Props) {
  return (
    <>
      <ul className="workflows">
        {workflows.map((workflow) => (
          <li key={workflow.id} aria-label={workflow.name}>
            <button type="button" className="workflow-name" onClick={() => onOpen(workflow.id)}>
              {workflow.name}
            </button>
            {workflow.isDefault && <span className="workflow-note">Mặc định</span>}
            {workflow.status && <span className="state" data-tone={STATUS_TONES[workflow.status]}>{WORKFLOW_STATUS_NAMES[workflow.status]}</span>}
            <span className="workflow-note">{`${workflow.feedbackCount} góp ý`}</span>
            {workflow.error && <p className="error">{workflow.error}</p>}
            <div className="workflow-actions">
              <Link className="btn" href={`/workflows/${workflow.id}`} {...tip('Đổi tên, thay key', 'left')}>
                Sửa
              </Link>
              {!workflow.isDefault && <ToggleWorkflowButton workflow={workflow} side="left" onChanged={onChanged} />}
            </div>
          </li>
        ))}
      </ul>
      <Link className="btn" href="/workflows/new">
        <Icon name="plus" />
        Tạo workflow
      </Link>
    </>
  );
}

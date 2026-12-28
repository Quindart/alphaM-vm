import { WORKFLOW_STATUS_NAMES, type Tone, type Workflow } from '@/entities/workflow';
import { ToggleWorkflowButton } from '@/features/edit-workflow';
import { Icon, tip } from '@/shared/ui';

interface Props {
  workflows: Workflow[];
  onOpen(id: number): void;
  onEdit(id: number): void;
  onCreate(): void;
  onChanged(): void;
}

const STATUS_TONES: Record<NonNullable<Workflow['status']>, Tone> = {
  pending: 'needs',
  ready: 'done',
  failed: 'failed',
  disabled: 'waiting',
};

export function WorkflowList({ workflows, onOpen, onEdit, onCreate, onChanged }: Props) {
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
              <button type="button" className="btn" onClick={() => onEdit(workflow.id)} {...tip('Đổi tên, thay key', 'left')}>
                Sửa
              </button>
              {!workflow.isDefault && <ToggleWorkflowButton workflow={workflow} side="left" onChanged={onChanged} />}
            </div>
          </li>
        ))}
      </ul>
      <button type="button" className="btn" onClick={onCreate}>
        <Icon name="plus" />
        Tạo workflow
      </button>
    </>
  );
}

import { WORKFLOW_STATUS_NAMES, type Workflow } from '@/entities/workflow';
import { ToggleWorkflowButton } from '@/features/edit-workflow';

interface Props {
  workflows: Workflow[];
  selected: Workflow;
  isAdmin: boolean;
  onSelect(id: number): void;
  onCreate(): void;
  onEdit(): void;
  onChanged(): void;
}

export function WorkflowSwitcher({ workflows, selected, isAdmin, onSelect, onCreate, onEdit, onChanged }: Props) {
  if (!isAdmin && workflows.length < 2) return null;
  return (
    <section className="card switcher" aria-label="Chọn workflow">
      <nav aria-label="Workflow">
        {workflows.map(({ id, name, status }) => (
          <button key={id} type="button" className="quiet" aria-pressed={id === selected.id} onClick={() => onSelect(id)}>
            {name}
            {status && <span className="tag" data-status={status}>{WORKFLOW_STATUS_NAMES[status]}</span>}
          </button>
        ))}
      </nav>
      {isAdmin && (
        <div className="actions">
          <button type="button" className="quiet" onClick={onEdit}>
            Sửa workflow
          </button>
          {!selected.isDefault && <ToggleWorkflowButton key={selected.id} workflow={selected} onChanged={onChanged} />}
          <button type="button" className="quiet" onClick={onCreate}>
            Tạo workflow
          </button>
        </div>
      )}
      {selected.error && <p className="error" role="alert">{selected.error}</p>}
    </section>
  );
}

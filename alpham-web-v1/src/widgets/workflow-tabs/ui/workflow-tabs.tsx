import { WORKFLOW_STATUS_NAMES, type Workflow } from '@/entities/workflow';

interface Props {
  workflows: Workflow[];
  selectedId: number | undefined;
  onSelect(id: number): void;
}

export function WorkflowTabs({ workflows, selectedId, onSelect }: Props) {
  return (
    <nav className="tabs" aria-label="Workflow">
      {workflows.map(({ id, name, status }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === selectedId}
          aria-description={status ? WORKFLOW_STATUS_NAMES[status] : undefined}
          title={status ? WORKFLOW_STATUS_NAMES[status] : undefined}
          onClick={() => onSelect(id)}
        >
          {status && <span className="dot" data-status={status} aria-hidden="true" />}
          {name}
        </button>
      ))}
    </nav>
  );
}

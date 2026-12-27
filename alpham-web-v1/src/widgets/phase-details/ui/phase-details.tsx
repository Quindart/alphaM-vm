import { motion } from 'motion/react';
import { useRef } from 'react';
import { PHASES, type PhaseKey, type Workflow } from '@/entities/workflow';
import { useReturnFocus } from '@/shared/lib';
import { Disclosure, Icon, IconButton } from '@/shared/ui';
import { PhaseConfig } from './phase-config.tsx';

interface Props {
  workflow: Workflow;
  phase: PhaseKey;
  isAdmin: boolean;
  onClose(): void;
  onDirtyChange(dirty: boolean): void;
  onSaved(): void;
}

const WITHOUT_CONFIG: readonly PhaseKey[] = ['received', 'review'];

export function PhaseDetails({ workflow, phase, isAdmin, onClose, onDirtyChange, onSaved }: Props) {
  const ref = useRef<HTMLElement>(null);
  useReturnFocus(ref);
  const { name, icon, actor, happens, doneWhen, onTrouble } = PHASES[phase];
  return (
    <motion.aside ref={ref} className="details" initial={{ opacity: 0.3 }} animate={{ opacity: 1 }} transition={{ duration: 0.22 }} aria-label={`Chi tiết: ${name}`}>
      <div className="details-title">
        <span className="node-icon">
          <Icon name={icon} />
        </span>
        <div>
          <h2>{name}</h2>
          <p>{actor}</p>
        </div>
        <IconButton icon="close" label="Đóng" hint="Đóng phần chi tiết" side="left" onClick={onClose} />
      </div>
      <dl>
        <dt>Việc diễn ra</dt>
        <dd>{happens}</dd>
        <dt>Xong khi</dt>
        <dd>{doneWhen}</dd>
        <dt>Nếu có trục trặc</dt>
        <dd>{onTrouble}</dd>
      </dl>
      {isAdmin && !WITHOUT_CONFIG.includes(phase) && (
        <Disclosure title="Cấu hình và API key">
          <PhaseConfig workflow={workflow} phase={phase} onDirtyChange={onDirtyChange} onSaved={onSaved} />
        </Disclosure>
      )}
    </motion.aside>
  );
}

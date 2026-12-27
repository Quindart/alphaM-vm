import { Icon, type IconName } from './icon.tsx';
import { tip } from './tip.ts';

interface Props {
  icon: IconName;
  label: string;
  hint: string;
  side?: 'left' | 'right';
  disabled?: boolean;
  expanded?: boolean;
  onClick(): void;
}

export function IconButton({ icon, label, hint, side, disabled, expanded, onClick }: Props) {
  return (
    <button type="button" className="icon-btn" aria-label={label} aria-expanded={expanded} disabled={disabled} onClick={onClick} {...tip(hint, side)}>
      <Icon name={icon} />
    </button>
  );
}

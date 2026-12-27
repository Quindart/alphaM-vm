import { motion, useIsPresent } from 'motion/react';
import { useState } from 'react';
import { feedbackStatus, PHASES, statusName, type FeedbackProgress } from '@/entities/workflow';
import { formatAgo, formatTime, SPRING } from '@/shared/lib';
import { IconButton, tip } from '@/shared/ui';

interface Props {
  item: FeedbackProgress;
  isNew?: boolean;
}

export function FeedbackRow({ item, isNew = false }: Props) {
  const [open, setOpen] = useState(false);
  const { text, tone } = feedbackStatus(item);
  const [firstText] = useState(text);
  const [settled, setSettled] = useState(!isNew);
  const isPresent = useIsPresent();

  return (
    <motion.article
      aria-label={item.id}
      data-new={isNew}
      style={{ overflow: settled && isPresent ? 'visible' : 'hidden' }}
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: 'auto', opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      onAnimationComplete={() => setSettled(true)}
      transition={{ duration: 0.35, ease: 'easeInOut' }}
    >
      <div className="row">
        <span className="row-id">{item.id}</span>
        <p className="row-message" data-open={open}>{item.message}</p>
        <motion.span key={text} className="state" data-tone={tone} initial={text === firstText ? false : { opacity: 0, y: 6, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={SPRING}>
          {text}
        </motion.span>
        {item.prUrl && (
          <a href={item.prUrl} target="_blank" rel="noreferrer" {...tip('Xem thay đổi trên GitHub')}>
            Xem bản sửa
          </a>
        )}
        <time dateTime={item.createdAt} title={formatTime(item.createdAt)}>
          {formatAgo(item.createdAt)}
        </time>
        <IconButton icon="clock" label="Thời điểm từng bước" hint="Xem góp ý này qua từng bước lúc nào" side="left" expanded={open} onClick={() => setOpen(!open)} />
      </div>
      {open && (
        <ol className="steps">
          {item.phases.map((phase) => (
            <li key={phase.key}>
              <span>{PHASES[phase.key].name}</span>
              <span>{phase.at ? `${statusName(phase)} · ${formatTime(phase.at)}` : statusName(phase)}</span>
            </li>
          ))}
        </ol>
      )}
    </motion.article>
  );
}

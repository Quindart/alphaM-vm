import { motion, useIsPresent } from 'motion/react';
import { useState } from 'react';
import { feedbackGuide, feedbackStatus, type FeedbackProgress } from '@/entities/workflow';
import { FeedbackActionButton } from '@/features/act-on-feedback';
import { formatAgo, formatTime, SPRING } from '@/shared/lib';

interface Props {
  item: FeedbackProgress;
  isAdmin: boolean;
  selected: boolean;
  isNew?: boolean;
  onSelect(): void;
}

export function FeedbackRow({ item, isAdmin, selected, isNew = false, onSelect }: Props) {
  const { text, tone } = feedbackStatus(item);
  const { action } = feedbackGuide(item, isAdmin);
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
      <div className="row" data-selected={selected}>
        <span className="row-id">{item.id}</span>
        <button
          type="button"
          className="row-message"
          aria-pressed={selected}
          aria-description="Bấm để xem đường đi của góp ý này trên sơ đồ"
          onClick={onSelect}
        >
          {item.message}
        </button>
        <motion.span
          key={text}
          className="state"
          data-tone={tone}
          initial={text === firstText ? false : { opacity: 0, y: 6, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={SPRING}
        >
          {text}
        </motion.span>
        <span className="row-action">{action && <FeedbackActionButton key={action.label} action={action} />}</span>
        <time dateTime={item.createdAt} title={formatTime(item.createdAt)}>
          {formatAgo(item.createdAt)}
        </time>
        {item.closure && <p className="row-reason">Lý do đóng: {item.closure.reason}</p>}
      </div>
    </motion.article>
  );
}

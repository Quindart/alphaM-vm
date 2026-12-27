import { motion } from 'motion/react';
import { feedbackGuide, feedbackStatus, type FeedbackProgress } from '@/entities/workflow';
import { FeedbackActionButton } from '@/features/act-on-feedback';
import { tip } from '@/shared/ui';

interface Props {
  item: FeedbackProgress;
  isAdmin: boolean;
  onReplay(): void;
  onClose(): void;
}

export function FeedbackRun({ item, isAdmin, onReplay, onClose }: Props) {
  const { text, tone } = feedbackStatus(item);
  const guide = feedbackGuide(item, isAdmin);
  return (
    <motion.section
      className="run"
      data-tone={tone}
      aria-label={`Đang xem ${item.id}`}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="run-text">
        <p className="run-title">
          <span>{item.id}</span>
          <span className="state" data-tone={tone}>{text}</span>
          <strong>{item.message}</strong>
        </p>
        <p>{guide.text}</p>
      </div>
      {guide.action && <FeedbackActionButton key={guide.action.label} action={guide.action} />}
      <button type="button" className="btn" onClick={onReplay} {...tip('Chạy lại đường đi của góp ý này trên sơ đồ')}>
        Chạy lại
      </button>
      <button type="button" className="btn" onClick={onClose} {...tip('Bỏ chọn, quay về tình trạng của mọi góp ý', 'left')}>
        Xem tất cả
      </button>
    </motion.section>
  );
}

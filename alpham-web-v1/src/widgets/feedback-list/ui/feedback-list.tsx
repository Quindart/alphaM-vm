import { AnimatePresence } from 'motion/react';
import type { FeedbackProgress, Roadmap } from '@/entities/workflow';
import { formatTime } from '@/shared/lib';
import { Disclosure } from '@/shared/ui';
import { useListChanges } from '../model/use-list-changes.ts';
import { FeedbackRow } from './feedback-row.tsx';

interface Props {
  roadmap: Roadmap | null;
  error: string;
}

export function FeedbackList({ roadmap, error }: Props) {
  const { added, justDone } = useListChanges(roadmap);
  const isActive = ({ id, currentPhase }: FeedbackProgress) => currentPhase !== null || justDone.has(id);
  const active = roadmap?.feedback.filter(isActive) ?? [];
  const finished = roadmap?.feedback.filter((item) => !isActive(item)) ?? [];

  return (
    <section className="list" aria-label="Góp ý đang xử lý">
      <div className="list-title">
        <h2>Góp ý đang xử lý</h2>
        {roadmap && <span>{roadmap.updatedAt ? `Cập nhật lúc ${formatTime(roadmap.updatedAt)}` : 'Chưa có dữ liệu từ GitHub'}</span>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!roadmap && !error && <p role="status">Đang tải…</p>}
      {roadmap && (
        <AnimatePresence initial={false}>
          {active.map((item) => (
            <FeedbackRow key={item.id} item={item} isNew={added.has(item.id)} />
          ))}
        </AnimatePresence>
      )}
      {roadmap && active.length === 0 && <p className="empty">Chưa có góp ý nào đang xử lý. Bấm "Gửi góp ý" ở góc trên để bắt đầu.</p>}
      {roadmap && roadmap.completed > 0 && (
        <Disclosure title={`Đã hoàn thành (${roadmap.completed})`}>
          {finished.map((item) => (
            <FeedbackRow key={item.id} item={item} />
          ))}
        </Disclosure>
      )}
    </section>
  );
}

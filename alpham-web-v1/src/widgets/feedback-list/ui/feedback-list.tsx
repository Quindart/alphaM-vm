import { AnimatePresence } from 'motion/react';
import type { FeedbackProgress, Roadmap } from '@/entities/workflow';
import { formatTime } from '@/shared/lib';
import { Disclosure } from '@/shared/ui';
import { useListChanges } from '../model/use-list-changes.ts';
import { FeedbackRow } from './feedback-row.tsx';

interface Props {
  roadmap: Roadmap | null;
  error: string;
  isAdmin: boolean;
  selectedId: string | null;
  onSelect(id: string): void;
}

export function FeedbackList({ roadmap, error, isAdmin, selectedId, onSelect }: Props) {
  const { added, justDone } = useListChanges(roadmap);
  const isActive = ({ id, currentPhase }: FeedbackProgress) => currentPhase !== null || justDone.has(id);
  const open = roadmap?.feedback.filter(({ closure }) => !closure) ?? [];
  const closed = roadmap?.feedback.filter(({ closure }) => closure) ?? [];
  const active = open.filter(isActive);
  const finished = open.filter((item) => !isActive(item));

  return (
    <section className="list" aria-label="Góp ý đang xử lý">
      <div className="list-title">
        <h2>Góp ý đang xử lý</h2>
        <span>Bấm vào một góp ý để xem đường đi của nó trên sơ đồ</span>
        {roadmap && <span>{roadmap.updatedAt ? `Cập nhật lúc ${formatTime(roadmap.updatedAt)}` : 'Chưa có dữ liệu từ GitHub'}</span>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!roadmap && !error && <p role="status">Đang tải…</p>}
      {roadmap && (
        <AnimatePresence initial={false}>
          {active.map((item) => (
            <FeedbackRow key={item.id} item={item} isAdmin={isAdmin} selected={selectedId === item.id} isNew={added.has(item.id)} onSelect={() => onSelect(item.id)} />
          ))}
        </AnimatePresence>
      )}
      {roadmap && active.length === 0 && <p className="empty">Chưa có góp ý nào đang xử lý. Bấm "Gửi góp ý" ở góc trên để bắt đầu.</p>}
      {roadmap && roadmap.completed > 0 && (
        <Disclosure title={`Đã hoàn thành (${roadmap.completed})`}>
          {finished.map((item) => (
            <FeedbackRow key={item.id} item={item} isAdmin={isAdmin} selected={selectedId === item.id} onSelect={() => onSelect(item.id)} />
          ))}
        </Disclosure>
      )}
      {roadmap && roadmap.closed > 0 && (
        <Disclosure title={`Đã đóng (${roadmap.closed})`}>
          {closed.map((item) => (
            <FeedbackRow key={item.id} item={item} isAdmin={isAdmin} selected={selectedId === item.id} onSelect={() => onSelect(item.id)} />
          ))}
        </Disclosure>
      )}
    </section>
  );
}

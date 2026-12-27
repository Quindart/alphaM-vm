import { useCallback, type ReactNode } from 'react';
import { getRoadmap, PHASE_NAMES, type PhaseKey } from '@/entities/workflow';
import { messageOf } from '@/shared/api';
import { formatTime, usePolling } from '@/shared/lib';
import { FeedbackItem } from './feedback-item.tsx';

interface Props {
  workflowId: number;
  refreshKey: number;
  selected: PhaseKey | null;
  onSelect?: (phase: PhaseKey) => void;
  children?: ReactNode;
}

export function WorkflowRoadmap({ workflowId, refreshKey, selected, onSelect, children }: Props) {
  const load = useCallback(() => getRoadmap(workflowId), [workflowId]);
  const { data, error } = usePolling(load, messageOf, refreshKey);

  return (
    <>
      <section className="card" aria-label="Roadmap workflow">
        <h2>Roadmap</h2>
        {!data && !error && <p role="status">Đang tải…</p>}
        {data && (
          <>
            <ol className="roadmap">
              {data.phases.map(({ key, count }) => {
                const content = (
                  <>
                    <span className="phase-name">{PHASE_NAMES[key]}</span>
                    <span className="phase-count">{count} góp ý</span>
                  </>
                );
                return (
                  <li key={key} data-active={count > 0}>
                    {onSelect ? (
                      <button type="button" aria-pressed={selected === key} onClick={() => onSelect(key)}>
                        {content}
                      </button>
                    ) : (
                      <div>{content}</div>
                    )}
                  </li>
                );
              })}
            </ol>
            <p className="note">
              <span>{data.completed} góp ý đã hoàn thành</span>
              <span>{data.updatedAt ? `Cập nhật lần cuối: ${formatTime(data.updatedAt)}` : 'Chưa có dữ liệu từ GitHub'}</span>
            </p>
            {onSelect && <p className="note">Chọn một phase để xem config và API key.</p>}
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </section>
      {children}
      {data && (
        <section className="card secondary" aria-label="Tiến độ góp ý">
          <h2>Tiến độ góp ý</h2>
          {data.feedback.map((item) => (
            <FeedbackItem key={item.id} item={item} />
          ))}
          {data.feedback.length === 0 && <p className="empty">Chưa có góp ý nào.</p>}
        </section>
      )}
    </>
  );
}

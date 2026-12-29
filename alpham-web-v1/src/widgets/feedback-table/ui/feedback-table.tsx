import { useState } from 'react';
import { listFeedback, type ManagedFeedback } from '@/entities/feedback';
import { feedbackGuide, feedbackStatus, type Tone } from '@/entities/workflow';
import { FeedbackActionButton } from '@/features/act-on-feedback';
import { CloseFeedbackDialog, ReopenFeedbackButton } from '@/features/close-feedback';
import { messageOf } from '@/shared/api';
import { formatAgo, formatTime, usePolling } from '@/shared/lib';
import { tip } from '@/shared/ui';

interface StatusGroup {
  value: string;
  label: string;
  closed?: boolean;
  tones?: readonly Tone[];
}

const STATUS_GROUPS: readonly StatusGroup[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'needs', label: 'Cần xử lý', tones: ['needs'] },
  { value: 'running', label: 'Đang chạy', tones: ['running', 'waiting'] },
  { value: 'stuck', label: 'Lỗi hoặc tạm dừng', tones: ['failed', 'stopped'], closed: false },
  { value: 'done', label: 'Hoàn thành', tones: ['done'] },
  { value: 'closed', label: 'Đã đóng', closed: true },
];

const fold = (text: string): string => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');

const inGroup = ({ closed, tones }: StatusGroup, { progress }: ManagedFeedback): boolean =>
  (closed === undefined || closed === (progress.closure !== null)) && (!tones || tones.includes(feedbackStatus(progress).tone));

const matches = ({ progress, sender }: ManagedFeedback, query: string): boolean =>
  [progress.id, progress.message, sender.name, sender.email].some((field) => fold(field).includes(query));

export function FeedbackTable() {
  const [version, setVersion] = useState(0);
  const { data: items, error } = usePolling(listFeedback, messageOf, version);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [workflowId, setWorkflowId] = useState('all');
  const [closingId, setClosingId] = useState<string | null>(null);
  const refresh = () => setVersion((count) => count + 1);

  const workflows = [...new Map(items?.map(({ workflow }) => [workflow.id, workflow])).values()].sort((a, b) => a.id - b.id);
  const group = STATUS_GROUPS.find(({ value }) => value === status)!;
  const query = fold(search.trim());
  const shown =
    items?.filter((item) => inGroup(group, item) && (workflowId === 'all' || String(item.workflow.id) === workflowId) && matches(item, query)) ?? [];

  return (
    <>
      <div className="form filters">
        <div>
          <label htmlFor="feedback-search">Tìm góp ý</label>
          <input id="feedback-search" type="search" placeholder="Mã, nội dung, tên hoặc email" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        <div>
          <label htmlFor="feedback-status">Trạng thái</label>
          <select id="feedback-status" value={status} onChange={(event) => setStatus(event.target.value)}>
            {STATUS_GROUPS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="feedback-workflow">Workflow</label>
          <select id="feedback-workflow" value={workflowId} onChange={(event) => setWorkflowId(event.target.value)}>
            <option value="all">Tất cả</option>
            {workflows.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!items && !error && <p role="status">Đang tải…</p>}
      {items && items.length > 0 && <p className="hint" role="status">{shown.length} góp ý</p>}
      {items?.length === 0 && <p className="empty">Chưa có góp ý nào.</p>}
      {items && items.length > 0 && shown.length === 0 && <p className="empty">Không có góp ý nào khớp bộ lọc.</p>}
      <ul className="feedback">
        {shown.map((item) => (
          <FeedbackItem key={item.progress.id} item={item} onClose={() => setClosingId(item.progress.id)} onReopened={refresh} />
        ))}
      </ul>
      {closingId && (
        <CloseFeedbackDialog
          id={closingId}
          onCancel={() => setClosingId(null)}
          onClosed={() => {
            setClosingId(null);
            refresh();
          }}
        />
      )}
    </>
  );
}

interface ItemProps {
  item: ManagedFeedback;
  onClose(): void;
  onReopened(): void;
}

function FeedbackItem({ item, onClose, onReopened }: ItemProps) {
  const { progress, sender, workflow } = item;
  const { text, tone } = feedbackStatus(progress);
  const { action } = feedbackGuide(progress, true);

  return (
    <li>
      <p className="user-name">
        <strong>{progress.id}</strong>
        <span className="state" data-tone={tone}>{text}</span>
      </p>
      <p className="feedback-message">{progress.message}</p>
      <p className="user-name">
        <span>{sender.name}</span>
        <span>{sender.email}</span>
      </p>
      <p className="user-meta">
        <span>{workflow.name}</span>
        <span>{item.page}</span>
        <span>Bản {item.appVersion}</span>
        <time dateTime={progress.createdAt} title={formatTime(progress.createdAt)}>{formatAgo(progress.createdAt)}</time>
      </p>
      {progress.closure && <p className="feedback-reason">Lý do đóng: {progress.closure.reason}</p>}
      <div className="feedback-actions">
        {action && <FeedbackActionButton key={action.label} action={action} />}
        {item.closable && (
          <button type="button" className="btn" aria-label={`Đóng ${progress.id}`} onClick={onClose} {...tip('Không làm góp ý này, kèm lý do', 'left')}>
            Đóng
          </button>
        )}
        {progress.closure && <ReopenFeedbackButton id={progress.id} onReopened={onReopened} />}
      </div>
    </li>
  );
}

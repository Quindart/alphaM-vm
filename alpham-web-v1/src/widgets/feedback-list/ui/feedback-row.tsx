import { useState } from 'react';
import { feedbackStatus, PHASES, statusName, type FeedbackProgress } from '@/entities/workflow';
import { formatAgo, formatTime } from '@/shared/lib';
import { IconButton, tip } from '@/shared/ui';

interface Props {
  item: FeedbackProgress;
}

export function FeedbackRow({ item }: Props) {
  const [open, setOpen] = useState(false);
  const { text, tone } = feedbackStatus(item);

  return (
    <article aria-label={item.id}>
      <div className="row">
        <span className="row-id">{item.id}</span>
        <p className="row-message" data-open={open}>{item.message}</p>
        <span className="state" data-tone={tone}>{text}</span>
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
    </article>
  );
}

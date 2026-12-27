import { PHASE_NAMES, statusName, summaryOf, type FeedbackProgress } from '@/entities/workflow';
import { formatTime } from '@/shared/lib';

interface Props {
  item: FeedbackProgress;
}

export function FeedbackItem({ item }: Props) {
  return (
    <article className="feedback-item" aria-label={item.id}>
      <p className="note">
        <strong>{item.id}</strong>
        <span>{summaryOf(item)}</span>
        {item.prUrl && (
          <a href={item.prUrl} target="_blank" rel="noreferrer">
            Mở PR
          </a>
        )}
      </p>
      <p className="message">{item.message}</p>
      <div className="track" aria-hidden="true">
        {item.phases.map(({ key, status }) => (
          <span key={key} data-status={status} />
        ))}
      </div>
      <details>
        <summary>Chi tiết 7 phase</summary>
        <ol className="steps">
          {item.phases.map((phase) => (
            <li key={phase.key}>
              <span>{PHASE_NAMES[phase.key]}</span>
              <span>{phase.at ? `${statusName(phase)} · ${formatTime(phase.at)}` : statusName(phase)}</span>
            </li>
          ))}
        </ol>
      </details>
    </article>
  );
}

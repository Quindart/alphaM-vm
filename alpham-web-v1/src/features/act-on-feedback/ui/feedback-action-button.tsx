import { useEffect, useState } from 'react';
import type { FeedbackAction } from '@/entities/workflow';
import { tip } from '@/shared/ui';

interface Props {
  action: FeedbackAction;
}

const NOTICE_MS = 2_000;

export function FeedbackActionButton({ action }: Props) {
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  if (action.kind === 'link') {
    return (
      <a className="btn" href={action.href} target="_blank" rel="noreferrer" {...tip('Mở trên GitHub, trong thẻ mới', 'left')}>
        {action.label}
      </a>
    );
  }

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice('Đã sao chép');
    } catch {
      setNotice(value);
    }
  }

  return (
    <button type="button" className="btn" onClick={() => void copy(action.value)} {...tip(`Sao chép "${action.value}" để dán vào thread Slack`, 'left')}>
      {notice || action.label}
    </button>
  );
}

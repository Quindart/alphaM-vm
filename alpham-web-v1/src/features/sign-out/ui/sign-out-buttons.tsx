import { useState } from 'react';
import { deleteAllSessions, deleteSession } from '@/entities/session';
import { messageOf } from '@/shared/api';

interface Props {
  onSignedOut(): void;
}

export function SignOutButtons({ onSignedOut }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function signOut(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
      onSignedOut();
    } catch (error) {
      setError(messageOf(error));
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="btn" disabled={busy} onClick={() => void signOut(deleteSession)}>
        Đăng xuất
      </button>
      <button type="button" className="btn" disabled={busy} onClick={() => void signOut(deleteAllSessions)}>
        Đăng xuất mọi thiết bị
      </button>
      {error && <span role="status">{error}</span>}
    </>
  );
}

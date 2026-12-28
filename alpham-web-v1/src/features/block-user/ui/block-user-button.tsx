import { useState } from 'react';
import { updateUser, type UserAccount } from '@/entities/user';
import { messageOf } from '@/shared/api';
import { tip } from '@/shared/ui';

interface Props {
  account: UserAccount;
  onChanged(): void;
}

export function BlockUserButton({ account, onChanged }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { id, name, email, blocked } = account;
  const action = blocked ? 'Mở khoá' : 'Khoá';

  async function toggle() {
    if (!blocked && !window.confirm(`Khoá ${name}? Người này bị đăng xuất trên mọi thiết bị và không đăng nhập lại được. Góp ý đã gửi vẫn được giữ.`)) return;
    setBusy(true);
    setError('');
    try {
      await updateUser(id, { blocked: !blocked });
      onChanged();
    } catch (error) {
      setError(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="btn" aria-label={`${action} ${name} (${email})`} disabled={busy} onClick={() => void toggle()} {...tip(blocked ? 'Cho đăng nhập lại' : 'Đăng xuất và chặn đăng nhập', 'left')}>
        {action}
      </button>
      {error && <span className="error" role="alert">{error}</span>}
    </>
  );
}

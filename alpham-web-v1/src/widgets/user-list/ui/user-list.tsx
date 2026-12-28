import { useState } from 'react';
import { listUsers } from '@/entities/user';
import { BlockUserButton } from '@/features/block-user';
import { messageOf } from '@/shared/api';
import { formatAgo, formatTime, usePolling } from '@/shared/lib';

export function UserList() {
  const [version, setVersion] = useState(0);
  const { data: users, error } = usePolling(listUsers, messageOf, version);
  const refresh = () => setVersion((count) => count + 1);

  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      {!users && !error && <p role="status">Đang tải…</p>}
      {users?.length === 0 && <p className="empty">Chưa có ai đăng nhập.</p>}
      <ul className="users">
        {users?.map((account) => (
          <li key={account.id}>
            <div className="user-info">
              <p className="user-name">
                <strong>{account.name}</strong>
                {account.isAdmin && <span className="state" data-tone="done">Admin</span>}
                {account.blocked && <span className="state" data-tone="failed">Đã khoá</span>}
              </p>
              <p>{account.email}</p>
              <p className="user-meta">
                <span>{account.feedbackCount} góp ý</span>
                <span>
                  Đăng nhập <time dateTime={account.lastLoginAt} title={formatTime(account.lastLoginAt)}>{formatAgo(account.lastLoginAt)}</time>
                </span>
              </p>
            </div>
            {(!account.isAdmin || account.blocked) && <BlockUserButton account={account} onChanged={refresh} />}
          </li>
        ))}
      </ul>
    </>
  );
}

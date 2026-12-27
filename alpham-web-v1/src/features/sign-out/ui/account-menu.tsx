import { useState } from 'react';
import { IconButton } from '@/shared/ui';
import { SignOutButtons } from './sign-out-buttons.tsx';

interface Props {
  email: string;
  onSignedOut(): void;
}

export function AccountMenu({ email, onSignedOut }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="account"
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false);
      }}
    >
      <IconButton icon="person" label="Tài khoản" hint="Xem email đang đăng nhập và đăng xuất" side="left" expanded={open} onClick={() => setOpen(!open)} />
      {open && (
        <div className="account-menu">
          <p>{email}</p>
          <SignOutButtons onSignedOut={onSignedOut} />
        </div>
      )}
    </div>
  );
}

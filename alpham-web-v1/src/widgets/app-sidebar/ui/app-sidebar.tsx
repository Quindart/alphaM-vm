import { Icon, Link, type IconName } from '@/shared/ui';

interface Props {
  path: string;
}

const PAGES: { href: string; icon: IconName; label: string }[] = [
  { href: '/', icon: 'message', label: 'Góp ý' },
  { href: '/feedback', icon: 'list', label: 'Quản lý góp ý' },
  { href: '/workflows', icon: 'grid', label: 'Workflow' },
  { href: '/users', icon: 'people', label: 'Người dùng' },
];

export function AppSidebar({ path }: Props) {
  return (
    <nav className="sidebar" aria-label="Trang">
      {PAGES.map(({ href, icon, label }) => (
        <Link key={href} href={href} aria-current={path === href || path.startsWith(`${href}/`) ? 'page' : undefined}>
          <Icon name={icon} />
          {label}
        </Link>
      ))}
    </nav>
  );
}

import { useState, type ReactNode } from 'react';
import { branding } from '@/config/branding';
import { GlobalSearch } from './global-search';
import { LanguageToggle } from './language-toggle';
import { NotificationsBell } from './notifications-bell';
import { RoleSwitcher } from './role-switcher';
import { Sidebar } from './sidebar';
import { UserMenu } from './user-menu';

const COLLAPSE_KEY = 'kestrel-poc-studio:sidebar-collapsed';

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1' || window.innerWidth < 1180);
  const toggle = () => {
    setCollapsed((c) => {
      localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1');
      return !c;
    });
  };
  return (
    <div className="flex min-h-[100dvh] w-full bg-background">
      <Sidebar collapsed={collapsed} onToggle={toggle} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-5 backdrop-blur-md">
          <div className="hidden shrink-0 items-center gap-2 xl:flex">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-primary text-[9.5px] font-bold text-primary-foreground">{branding.logoInitials}</span>
            <span className="text-[12.5px] font-semibold text-foreground">{branding.companyName}</span>
            <span className="text-[12.5px] text-muted-foreground">/ {branding.productName}</span>
          </div>
          <div className="flex flex-1 justify-center xl:justify-start xl:pl-4">
            <GlobalSearch />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <NotificationsBell />
            <LanguageToggle />
            <RoleSwitcher />
            <UserMenu />
          </div>
        </header>
        <main className="min-w-0 flex-1 px-5 py-5 xl:px-7">{children}</main>
      </div>
    </div>
  );
}

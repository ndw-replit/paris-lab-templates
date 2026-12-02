import { useState, type ReactNode } from 'react';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { ApplicationDrawer } from '@/components/application-drawer';

const COLLAPSE_KEY = 'kestrel-shortlister.sidebar-collapsed';

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');
  const toggle = () =>
    setCollapsed((c) => {
      localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1');
      return !c;
    });
  return (
    <div className="paper-grain flex min-h-[100dvh] bg-background">
      <Sidebar collapsed={collapsed} onToggle={toggle} />
      <div className="relative z-[1] flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="mx-auto w-full max-w-[1480px] flex-1 px-6 py-6">{children}</main>
      </div>
      <ApplicationDrawer />
    </div>
  );
}

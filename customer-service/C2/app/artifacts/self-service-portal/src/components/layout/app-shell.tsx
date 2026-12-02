import { useState, type ReactNode } from 'react';
import { brand } from '@/config/brand';
import { Sidebar } from './sidebar';
import { Header } from './header';

const KEY = `${brand.shortName.toLowerCase()}-ssp-sidebar`;

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(KEY) === '1');
  return (
    <div className="paper-grain flex min-h-[100dvh] w-full bg-background">
      <Sidebar
        collapsed={collapsed}
        onToggle={() => {
          setCollapsed((c) => {
            localStorage.setItem(KEY, c ? '0' : '1');
            return !c;
          });
        }}
      />
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-6">{children}</main>
      </div>
    </div>
  );
}

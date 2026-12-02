import { useState, type ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { StarterDrawer } from "@/components/starter/starter-drawer";

const KEY = "kestrel-onboarding-hub:sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(KEY) === "1");
  const toggle = () => setCollapsed((c) => { localStorage.setItem(KEY, c ? "0" : "1"); return !c; });
  return (
    <div className="flex min-h-[100dvh] bg-background">
      <Sidebar collapsed={collapsed} onToggle={toggle} />
      <div className="flex-1 min-w-0 flex flex-col">
        <Header />
        <main className="flex-1 px-6 py-6 max-w-[1480px] w-full mx-auto">{children}</main>
      </div>
      <StarterDrawer />
    </div>
  );
}

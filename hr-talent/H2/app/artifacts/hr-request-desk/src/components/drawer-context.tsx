import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

interface DrawerCtx {
  openId: string | null;
  tab: string;
  open: (id: string, tab?: string) => void;
  close: () => void;
  setTab: (t: string) => void;
}

const Ctx = createContext<DrawerCtx | null>(null);

export function DrawerProvider({ children }: { children: ReactNode }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [tab, setTab] = useState("request");
  const value = useMemo<DrawerCtx>(() => ({
    openId, tab, setTab,
    open: (id, t) => { setOpenId(id); setTab(t ?? "request"); },
    close: () => setOpenId(null),
  }), [openId, tab]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDrawer(): DrawerCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useDrawer outside DrawerProvider");
  return v;
}

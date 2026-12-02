import { useCallback } from "react";
import { useLocation, useSearch } from "wouter";

export type DrawerTab = "checklist" | "handbook" | "plan";

/** Opens or closes the starter drawer via ?hire= and ?tab= on the current page. */
export function useStarterDrawer() {
  const [location, setLocation] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const hire = params.get("hire");
  const tab = (params.get("tab") as DrawerTab | null) ?? "checklist";
  const open = useCallback((id: string, t?: DrawerTab, path?: string) => {
    const p = new URLSearchParams(path ? "" : search);
    p.set("hire", id);
    if (t) p.set("tab", t); else p.delete("tab");
    setLocation(`${path ?? location}?${p.toString()}`);
  }, [location, search, setLocation]);
  const setTab = useCallback((t: DrawerTab) => {
    const p = new URLSearchParams(search);
    p.set("tab", t);
    setLocation(`${location}?${p.toString()}`, { replace: true });
  }, [location, search, setLocation]);
  const close = useCallback(() => {
    const p = new URLSearchParams(search);
    p.delete("hire"); p.delete("tab");
    const qs = p.toString();
    setLocation(qs ? `${location}?${qs}` : location);
  }, [location, search, setLocation]);
  return { hire, tab, open, close, setTab };
}

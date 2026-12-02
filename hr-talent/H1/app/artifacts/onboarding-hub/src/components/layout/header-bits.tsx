import type { ReactNode } from "react";
export { PersonAvatar } from "@/components/common/layout-bits";
export function StatusBadgeInline({ children }: { children: ReactNode }) {
  return <span className="inline-flex rounded-full bg-accent-soft border border-accent/50 px-2 py-0.5 text-[11px] font-medium text-accent-strong">{children}</span>;
}

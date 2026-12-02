import type { ReactNode } from "react";
import { brand } from "@/brand";

type FrameProps = {
  eyebrow: string;
  title: ReactNode;
  page: number;
  total?: number;
  children: ReactNode;
};

export default function Frame({ eyebrow, title, page, total = 7, children }: FrameProps) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <div className="relative h-screen w-screen overflow-hidden bg-bg font-body text-text">
      <div className="absolute inset-x-[5vw] bottom-[4.5vh] top-[6vh] flex flex-col">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-[0.8vw]">
            <span className="h-[1vw] w-[1vw] bg-accent" />
            <p className="text-[1vw] font-bold uppercase tracking-[0.2em] text-primary">{eyebrow}</p>
          </div>
          <p className="text-[1vw] font-semibold text-muted">{brand.productName}</p>
        </div>
        <h1 className="mt-[2.2vh] max-w-[88vw] font-display text-[2.9vw] font-extrabold leading-[1.1] tracking-tight text-primary [text-wrap:balance]">
          {title}
        </h1>
        <div className="mt-[3.6vh] flex min-h-0 flex-1 flex-col">{children}</div>
        <div className="mt-[2.4vh] flex items-center justify-between border-t border-line pt-[1.3vh] text-[0.9vw] text-muted">
          <span>{brand.companyName} · Business case · December 2026</span>
          <span className="font-semibold tabular-nums">
            {pad(page)} / {pad(total)}
          </span>
        </div>
      </div>
    </div>
  );
}

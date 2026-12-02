import type { ReactNode } from "react";
import { Building2, CalendarDays, CheckCircle2, Camera, Search, Flame } from "lucide-react";
import { brand } from "@/config/brand";
import { cn } from "@/lib/utils";

/** A Kestrel Fix phone frame, styled with the design-file brand (not the host app brand). */
export function FixFrame({ children, step, title, className, largeText, highContrast }: { children: ReactNode; step?: number; title: string; className?: string; largeText?: boolean; highContrast?: boolean }) {
  const p = brand.designFile.primary, a = brand.designFile.accent;
  return (
    <div className={cn("fix-frame relative mx-auto w-full max-w-[360px] rounded-[34px] border-[7px] border-[#1d2427] bg-[#1d2427] shadow-[0_30px_60px_-30px_rgba(15,82,87,0.55)]", largeText && "large-text", highContrast && "high-contrast", className)}>
      <div className="overflow-hidden rounded-[27px] bg-[#F7F5F0]">
        <div className="flex items-center justify-between px-5 pb-1 pt-2.5 text-[10.5px] font-semibold text-[#1d2427]">
          <span>09:41</span><span className="h-4 w-16 rounded-full bg-[#1d2427]" /><span>5G</span>
        </div>
        <div className="px-4 pb-3 pt-2" style={{ background: p }}>
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-bold tracking-tight text-white">{brand.designFile.productName}</span>
            {step != null && <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: a, color: p }}>{step}/4</span>}
          </div>
          <div className="mt-2 text-[17px] font-semibold leading-tight text-white">{title}</div>
          {step != null && (
            <div className="mt-2.5 flex gap-1">
              {[1, 2, 3, 4].map((i) => <span key={i} className="h-1 flex-1 rounded-full transition-all duration-500" style={{ background: i <= step ? a : "rgba(255,255,255,0.25)" }} />)}
            </div>
          )}
        </div>
        <div className="min-h-[430px] px-4 py-4 text-[#1d2427]">{children}</div>
      </div>
    </div>
  );
}

export const fixColors = { primary: brand.designFile.primary, accent: brand.designFile.accent };

/** Static rendering of each designed screen, for accessibility previews. */
export function FixStatic({ screenId, copy, largeText, highContrast }: { screenId: string; copy: string; largeText?: boolean; highContrast?: boolean }) {
  const p = brand.designFile.primary, a = brand.designFile.accent;
  const step = Number(screenId.replace("s", ""));
  return (
    <FixFrame step={step} title={copy} largeText={largeText} highContrast={highContrast}>
      {step === 1 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 rounded-xl border border-[#dfe5e3] bg-white px-3 py-2 text-[12px] fix-muted text-[#6b7b7a]"><Search className="h-3.5 w-3.5" />Lycee Montclair</div>
          {["Lycee Montclair", "Clinique Serenval", "Parc Lumen"].map((n, i) => (
            <div key={n} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm" style={i === 0 ? { outline: `2px solid ${p}` } : undefined}>
              <span className="grid h-8 w-8 place-items-center rounded-xl" style={{ background: `${p}14`, color: p }}><Building2 className="h-4 w-4" /></span>
              <span className="text-[13px] font-semibold">{n}</span>
            </div>
          ))}
        </div>
      )}
      {step === 2 && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">{["Heating", "Electrical", "Plumbing"].map((c, i) => <span key={c} className="rounded-full px-3 py-1 text-[12px] font-medium" style={i === 0 ? { background: p, color: "#fff" } : { background: "#fff", border: "1px solid #dfe5e3" }}>{c}</span>)}</div>
          <div className="h-20 rounded-2xl border border-[#dfe5e3] bg-white p-3 text-[12px] fix-muted text-[#6b7b7a]">Radiators cold on floor 2…</div>
          <div className="flex gap-2">{[0, 1, 2].map((i) => <span key={i} className="grid h-16 w-16 place-items-center rounded-xl border-2 border-dashed border-[#c7d1cf] text-[#6b7b7a]"><Camera className="h-4 w-4" /></span>)}</div>
        </div>
      )}
      {step === 3 && (
        <div className="grid grid-cols-2 gap-2">
          {["Mon 30", "Tue 1", "Wed 2", "Thu 3"].flatMap((d, i) => ["AM", "PM"].map((h, j) => (
            <span key={d + h} className="rounded-xl bg-white p-2 text-[12px] shadow-sm fix-sm" style={i === 1 && j === 1 ? { background: p, color: "#fff" } : undefined}>
              <CalendarDays className="mb-1 h-3.5 w-3.5" />{d} · {h}
            </span>
          )))}
        </div>
      )}
      {step === 4 && (
        <div className="space-y-3 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12" style={{ color: p }} />
          <div className="rounded-2xl bg-white p-4 text-left shadow-sm">
            <div className="text-[11px] uppercase tracking-wider fix-muted text-[#6b7b7a]">Reference</div>
            <div className="font-mono text-lg font-bold">BKG-204</div>
            <div className="mt-2 flex items-center gap-2 text-[13px]"><Flame className="h-4 w-4" style={{ color: a }} />Luc Faure</div>
          </div>
          <span className="block rounded-2xl py-2.5 text-[13px] font-semibold" style={{ background: a, color: p }}>Add to calendar</span>
        </div>
      )}
    </FixFrame>
  );
}

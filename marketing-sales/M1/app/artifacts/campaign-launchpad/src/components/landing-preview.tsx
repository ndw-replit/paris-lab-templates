import { brand } from "@/config/brand";
import { useI18n } from "@/i18n";
import { LeadForm } from "@/components/new-lead-form";
import type { CopySnapshot } from "@/store/types";
import classroom from "@/assets/classroom.jpg";
import { ClipboardCheck, Clock, ShieldCheck } from "lucide-react";

export function LandingPreview({ copy, interactive = true, compact = false }: { copy: CopySnapshot; interactive?: boolean; compact?: boolean }) {
  const { t } = useI18n();
  const steps = [
    { icon: ClipboardCheck, title: t("landing.step1"), body: t("landing.step1Body") },
    { icon: ShieldCheck, title: t("landing.step2"), body: t("landing.step2Body") },
    { icon: Clock, title: t("landing.step3"), body: t("landing.step3Body") },
  ];
  return (
    <div className="overflow-hidden rounded-lg border bg-card shadow-[0_12px_40px_-18px_hsl(var(--primary)/.35)]" data-testid="landing-preview">
      <div className="flex items-center gap-2 border-b bg-secondary/60 px-3 py-2">
        <span className="flex gap-1"><span className="h-2 w-2 rounded-full bg-border" /><span className="h-2 w-2 rounded-full bg-border" /><span className="h-2 w-2 rounded-full bg-border" /></span>
        <span className="mx-auto truncate rounded bg-card px-3 py-0.5 font-mono text-[10px] text-muted-foreground">{brand.emailDomain}/{t("landing.slug")}</span>
      </div>
      <div className="flex items-center justify-between bg-primary px-5 py-2.5 text-primary-foreground">
        <span className="flex items-center gap-2 text-xs font-semibold">
          <span className="flex h-5 w-5 items-center justify-center rounded bg-accent text-[9px] font-bold text-accent-foreground">{brand.logoInitials}</span>
          {brand.companyName}
        </span>
        <span className="text-[10px] opacity-70">Lyon · Grenoble · Annecy · Saint-Etienne</span>
      </div>
      <div className="relative">
        <img src={classroom} alt="" className={`w-full object-cover ${compact ? "h-28" : "h-44"}`} />
        <div className="absolute inset-0 bg-gradient-to-t from-primary/90 via-primary/50 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5 text-primary-foreground">
          <h3 className="text-2xl font-semibold leading-tight tracking-tight break-words" data-testid="preview-headline">{copy.headline || "\u00a0"}</h3>
        </div>
      </div>
      <div className="space-y-4 p-5">
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground break-words" data-testid="preview-audience">{copy.audience}</p>
        <p className="text-sm leading-relaxed break-words" data-testid="preview-offer">{copy.offer}</p>
        <span className="inline-flex rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground" data-testid="preview-cta">{copy.callToAction}</span>
        {!compact && (
          <div className="grid grid-cols-3 gap-2 pt-2">
            {steps.map((s) => (
              <div key={s.title} className="rounded-md border bg-secondary/30 p-2.5">
                <s.icon className="mb-1.5 h-4 w-4 text-primary" strokeWidth={1.6} />
                <p className="text-[11px] font-semibold leading-tight">{s.title}</p>
                <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">{s.body}</p>
              </div>
            ))}
          </div>
        )}
        {interactive && (
          <div className="rounded-md border border-primary/15 bg-secondary/50 p-4">
            <p className="text-sm font-semibold">{t("landing.formTitle")}</p>
            <p className="mb-3 text-[11px] text-muted-foreground">{t("landing.formNote")}</p>
            <LeadForm fixedIntent="requested_call" viaLandingPage variant="landing" submitLabel={copy.callToAction || t("landing.submit")} />
          </div>
        )}
        <p className="text-[10px] italic text-muted-foreground">{t("calc.note")}</p>
      </div>
    </div>
  );
}

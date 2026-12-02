import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { branding } from '@/config/branding';
import { ModuleScreen } from '@/components/previews/module-screen';
import type { Configuration } from '@/data/types';
import { useI18n } from '@/i18n';
import { CalloutCard } from './callout-card';

/** Full-screen guided walkthrough for an approved pack. Read-only: never changes the saved pack. */
export function WalkthroughOverlay({ config, prospectName, versionLabel, onExit }: { config: Configuration; prospectName: string; versionLabel: string; onExit: () => void }) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const steps = config.steps;
  const total = steps.length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onExit();
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(total - 1, i + 1));
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onExit, total]);

  useEffect(() => {
    const target = steps[index]?.target;
    if (!target) return;
    const el = document.querySelector(`[data-walkthrough] [data-widget="${target}"]`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [index, steps]);

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex flex-col bg-[hsl(var(--sidebar))] text-white"
      data-testid="walkthrough-overlay"
      data-walkthrough
    >
      <div className="flex items-center gap-3 border-b border-white/10 px-6 py-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-[11px] font-bold text-[hsl(var(--accent-foreground))]">{branding.logoInitials}</span>
        <div className="min-w-0">
          <div className="truncate text-[13px] font-semibold">{t('walkthrough.presenting', { prospect: prospectName })}</div>
          <div className="truncate text-[11px] text-white/50">{branding.companyName} · {versionLabel}</div>
        </div>
        <div className="ml-auto flex items-center gap-4">
          <span className="text-[12px] tabular-nums text-white/60" data-testid="text-walkthrough-counter">{total ? t('tour.stepOf', { n: index + 1, total }) : ''}</span>
          <button type="button" onClick={onExit} data-testid="button-exit-walkthrough" className="flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-[12px] font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white">
            <X className="h-3.5 w-3.5" />{t('walkthrough.exit')}
          </button>
        </div>
      </div>
      <div className="grid min-h-0 flex-1 gap-6 overflow-hidden p-6 lg:grid-cols-[1fr_360px]">
        <motion.div initial={{ scale: 0.98, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.1, duration: 0.4 }} className="min-h-0 overflow-auto rounded-xl">
          <ModuleScreen config={config} prospectName={prospectName} active={steps[index]?.target ?? null} />
        </motion.div>
        <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2, duration: 0.4 }} className="flex flex-col justify-end gap-4 lg:justify-center">
          {total > 0 ? (
            <CalloutCard dark steps={steps} index={index} accent={config.accent} onPrev={() => setIndex((i) => Math.max(0, i - 1))} onNext={() => setIndex((i) => Math.min(total - 1, i + 1))} onFinish={onExit} />
          ) : (
            <p className="text-white/60">{t('tour.emptyBody')}</p>
          )}
          <p className="text-[11px] text-white/35">{t('walkthrough.keys')}</p>
        </motion.div>
      </div>
    </motion.div>,
    document.body,
  );
}

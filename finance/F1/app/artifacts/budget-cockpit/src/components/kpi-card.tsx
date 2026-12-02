import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export function KpiCard({ label, value, sub, icon: Icon, tone = 'default', index = 0, children, testId }: { label: ReactNode; value: ReactNode; sub?: ReactNode; icon?: LucideIcon; tone?: 'default' | 'alert' | 'accent' | 'ok'; index?: number; children?: ReactNode; testId?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.04 * index, ease: [0.2, 0.7, 0.2, 1] }}
      className={cn(
        'group relative overflow-hidden rounded-lg border bg-card px-4 py-3.5 shadow-[0_1px_0_hsl(var(--primary)/0.04)] transition-colors hover:border-[hsl(var(--primary)/0.25)]',
        tone === 'alert' && 'before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-[hsl(var(--destructive))]',
        tone === 'accent' && 'before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-accent',
        tone === 'ok' && 'before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-[hsl(var(--ok))]',
      )}
      data-testid={testId}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="text-[11px] font-semibold uppercase tracking-[0.11em] text-muted-foreground">{label}</div>
        {Icon && <Icon className="h-3.5 w-3.5 text-muted-foreground/70 transition-colors group-hover:text-primary" />}
      </div>
      <div className={cn('mt-1.5 text-[22px] font-semibold tabular-nums tracking-[-0.02em]', tone === 'alert' ? 'text-[hsl(var(--destructive))]' : 'text-foreground')}>{value}</div>
      {sub && <div className="mt-0.5 text-[12px] text-muted-foreground tabular-nums">{sub}</div>}
      {children}
    </motion.div>
  );
}

import type { LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';

export function KpiCard({ label, value, hint, icon: Icon, index = 0, testId }: { label: string; value: string | number; hint: string; icon: LucideIcon; index?: number; testId: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 * index, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="group relative overflow-hidden rounded-xl border border-card-border bg-card p-4 transition-shadow hover:shadow-[0_10px_30px_-20px_hsl(var(--primary)/0.5)]"
    >
      <div className="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 bg-accent transition-transform duration-500 group-hover:scale-x-100" />
      <div className="flex items-start justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{label}</span>
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/[0.07] text-primary">
          <Icon className="h-3.5 w-3.5" />
        </span>
      </div>
      <div data-testid={testId} className="mt-2 text-[30px] font-semibold leading-none tracking-tight text-primary tabular-nums">
        {value}
      </div>
      <p className="mt-2 text-[12px] text-muted-foreground">{hint}</p>
    </motion.div>
  );
}

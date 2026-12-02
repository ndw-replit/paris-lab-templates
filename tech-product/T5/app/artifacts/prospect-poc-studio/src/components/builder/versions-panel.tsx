import { motion } from 'framer-motion';
import { Eye, GitCommitHorizontal, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PersonAvatar } from '@/components/common/person-chip';
import type { ConfigVersion } from '@/data/types';
import { useI18n } from '@/i18n';
import { personName } from '@/store/selectors';
import { cn } from '@/lib/utils';

export function VersionsPanel({ versions, highlight, fixedId, onView }: { versions: ConfigVersion[]; highlight?: string | null; fixedId?: string; onView: (v: ConfigVersion) => void }) {
  const { t, versionName, fmtDateTime } = useI18n();
  if (!versions.length) return <p className="py-4 text-center text-[12px] text-muted-foreground">{t('builder.noVersions')}</p>;
  return (
    <ol className="relative space-y-1">
      <span className="absolute bottom-3 left-[11px] top-3 w-px bg-border" />
      {versions.map((v, i) => (
        <motion.li key={v.id} initial={i === 0 ? { opacity: 0, x: -6 } : false} animate={{ opacity: 1, x: 0 }}
          className={cn('relative flex items-start gap-3 rounded-md py-1.5 pl-0 pr-1 transition-colors', highlight === v.id && 'bg-[hsl(var(--accent-soft))]')} data-testid={`version-${v.number}`}
        >
          <span className="relative z-10 mt-0.5 flex h-[23px] w-[23px] shrink-0 items-center justify-center rounded-full border border-border bg-card text-primary">
            <GitCommitHorizontal className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="rounded bg-primary px-1.5 py-px text-[10px] font-bold text-primary-foreground">v{v.number}</span>
              <span className="truncate text-[12.5px] font-medium">{versionName(v)}</span>
              {fixedId === v.id && <span className="inline-flex items-center gap-0.5 rounded bg-accent/40 px-1 text-[9.5px] font-semibold text-accent-foreground"><Lock className="h-2.5 w-2.5" />{t('builder.fixedInPack')}</span>}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <PersonAvatar id={v.createdBy} />
              <span className="truncate">{personName(v.createdBy)} · {fmtDateTime(v.createdAt)}</span>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => onView(v)} data-testid={`button-view-version-${v.number}`} aria-label={t('builder.viewVersion')}>
            <Eye className="h-3.5 w-3.5" />
          </Button>
        </motion.li>
      ))}
    </ol>
  );
}

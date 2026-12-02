import type { Lang } from '@/data/types';
import { setLanguage } from '@/store/actions';
import { useAppState } from '@/store/store';
import { cn } from '@/lib/utils';

export function LanguageToggle() {
  const { language } = useAppState();
  return (
    <div className="relative flex h-8 items-center rounded-md border border-border bg-card p-0.5" role="group">
      {(['en', 'fr'] as Lang[]).map((l) => (
        <button key={l} type="button" onClick={() => setLanguage(l)} data-testid={`button-lang-${l}`}
          className={cn('relative z-10 h-full rounded px-2 text-[11px] font-semibold uppercase tracking-wide transition-colors', language === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

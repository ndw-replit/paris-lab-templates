import { brand } from '@/config/brand';
import { TODAY } from '@/data/seed';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/I18nProvider';
import { GlobalSearch } from './global-search';
import { NotificationsMenu } from './notifications-menu';
import { PersonSwitcher, UserMenu } from './user-menu';

export function Header() {
  const { t, fmt, lang, setLang } = useI18n();
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur lg:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-primary text-[11px] font-bold text-accent md:hidden">{brand.logoInitials}</div>
        <div className="hidden min-w-0 leading-tight sm:block">
          <div className="truncate text-[13px] font-semibold text-foreground">{brand.companyName}</div>
          <div className="truncate text-[11px] text-muted-foreground">{brand.productName} · {t('app.tagline')}</div>
        </div>
      </div>
      <div className="flex flex-1 justify-center px-2">
        <GlobalSearch />
      </div>
      <div className="flex items-center gap-2">
        <span className="hidden whitespace-nowrap text-[11px] text-muted-foreground lg:inline" data-testid="text-today">
          {t('header.today')}: <span className="tnum font-medium text-foreground">{fmt.date(TODAY)}</span>
        </span>
        <div role="group" aria-label={t('header.language')} className="flex h-8 items-center rounded-md border border-border bg-card p-0.5">
          {(['en', 'fr'] as const).map((l) => (
            <button
              key={l}
              type="button"
              data-testid={`button-lang-${l}`}
              onClick={() => setLang(l)}
              className={cn('h-6 rounded px-2 text-[11px] font-semibold uppercase transition-colors', lang === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
            >
              {l}
            </button>
          ))}
        </div>
        <NotificationsMenu />
        <PersonSwitcher />
        <UserMenu />
      </div>
    </header>
  );
}

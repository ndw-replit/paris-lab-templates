import { Link } from 'wouter';
import { Compass } from 'lucide-react';
import { useI18n } from '@/i18n';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="relative mb-5">
        <div className="absolute -inset-4 rounded-full bg-accent/25" />
        <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-primary/15 bg-card text-primary">
          <Compass className="h-6 w-6" />
        </div>
      </div>
      <div className="tnum text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">404</div>
      <h1 className="mt-1 text-xl font-semibold text-primary">{t('notFound.title')}</h1>
      <p className="mt-1 max-w-sm text-[13px] text-muted-foreground">{t('notFound.body')}</p>
      <Link href="/" className="mt-5 rounded-md bg-primary px-4 py-2 text-[13px] font-medium text-primary-foreground hover:bg-primary/90" data-testid="link-not-found-home">
        {t('notFound.back')}
      </Link>
    </div>
  );
}

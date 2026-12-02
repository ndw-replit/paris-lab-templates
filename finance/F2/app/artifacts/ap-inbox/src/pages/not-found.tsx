import { Link } from 'wouter';
import { Compass, ArrowLeft } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center rise">
      <p className="tnum text-[64px] font-semibold leading-none tracking-tighter text-primary/15">404</p>
      <div className="-mt-6 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card">
        <Compass className="h-5 w-5 text-primary" strokeWidth={1.6} />
      </div>
      <h1 className="mt-4 text-[18px] font-semibold">{t('notFound.title')}</h1>
      <p className="mt-1 max-w-sm text-[13px] text-muted-foreground">{t('notFound.body')}</p>
      <Link href="/" className="mt-5 inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[12px] font-medium text-primary-foreground" data-testid="link-home">
        <ArrowLeft className="h-3.5 w-3.5" /> {t('notFound.back')}
      </Link>
    </div>
  );
}

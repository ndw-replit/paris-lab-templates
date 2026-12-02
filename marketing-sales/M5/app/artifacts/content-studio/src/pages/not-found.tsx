import { Link } from 'wouter';
import { Compass } from 'lucide-react';
import { useI18n } from '@/i18n/use-i18n';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <span className="text-[64px] font-semibold leading-none tracking-tight text-primary/15 tnum">404</span>
      <Compass className="-mt-8 h-8 w-8 text-accent" />
      <h1 className="mt-4 text-lg font-semibold">{t('nf.title')}</h1>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{t('nf.body')}</p>
      <Link href="/" className="mt-5 inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90" data-testid="link-back-home">{t('nf.home')}</Link>
    </div>
  );
}

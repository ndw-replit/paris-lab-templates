import { Link } from 'wouter';
import { useI18n } from '@/i18n/i18n';
import { brand } from '@/config/brand';
import { Compass } from 'lucide-react';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center rise">
      <div className="id-mono mb-3 text-muted-foreground">404</div>
      <div className="mb-5 flex size-14 items-center justify-center rounded-full border border-border bg-card text-primary"><Compass className="size-6" /></div>
      <h1 className="text-xl font-semibold tracking-tight">{t('notFound.title')}</h1>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{t('notFound.body', { app: brand.appName })}</p>
      <Link href="/" className="mt-5 inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90" data-testid="link-home">{t('notFound.cta')}</Link>
    </div>
  );
}

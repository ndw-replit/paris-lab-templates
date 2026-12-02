import { Link } from 'wouter';
import { Compass } from 'lucide-react';
import { useI18n } from '@/i18n/i18n';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[60vh] items-center justify-center rise-in">
      <div className="max-w-md text-center">
        <p className="font-mono text-[12px] tracking-[0.2em] text-muted-foreground">404</p>
        <div className="mx-auto my-4 flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary">
          <Compass className="h-6 w-6" strokeWidth={1.6} />
        </div>
        <h1 className="text-[20px] font-semibold tracking-tight">{t('notFound.title')}</h1>
        <p className="mt-2 text-[13px] text-muted-foreground">{t('notFound.body')}</p>
        <Link href="/" className="mt-5 inline-flex h-8 items-center rounded-md bg-primary px-4 text-[12.5px] font-medium text-primary-foreground hover:bg-primary/90" data-testid="link-home">
          {t('notFound.back')}
        </Link>
      </div>
    </div>
  );
}

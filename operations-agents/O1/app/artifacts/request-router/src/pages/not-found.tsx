import { Link } from 'wouter';
import { ArrowLeft, Compass } from 'lucide-react';
import { useI18n } from '@/i18n/language';
import { useDocumentTitle } from '@/components/kit';

export default function NotFound() {
  const { t } = useI18n();
  useDocumentTitle(t('notFound.title'));
  return (
    <div className="flex min-h-[60vh] items-center justify-center rise">
      <div className="card-surface max-w-md p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent/25 text-gold-ink">
          <Compass className="h-6 w-6" />
        </div>
        <div className="font-mono text-[12px] font-semibold tracking-[0.2em] text-muted-foreground">404</div>
        <h1 className="mt-1 text-[20px] font-semibold text-primary">{t('notFound.title')}</h1>
        <p className="mt-2 text-[13px] text-muted-foreground">{t('notFound.body')}</p>
        <Link href="/" className="mt-5 inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-[13px] font-medium text-primary-foreground" data-testid="link-back-home">
          <ArrowLeft className="h-4 w-4" />
          {t('notFound.back')}
        </Link>
      </div>
    </div>
  );
}

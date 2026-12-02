import { Link } from 'wouter';
import { Compass } from 'lucide-react';
import { useT } from '@/i18n/translations';
import { usePageTitle } from '@/components/common';

export default function NotFound() {
  usePageTitle('title.notFound');
  const { t } = useT();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary">
        <Compass className="h-6 w-6" />
      </div>
      <h1 className="text-[20px] font-semibold">{t('title.notFound')}</h1>
      <p className="mt-1 max-w-sm text-[13px] text-muted-foreground">{t('notFound.body')}</p>
      <Link href="/" className="mt-4 rounded-md bg-primary px-4 py-2 text-[13px] font-medium text-primary-foreground" data-testid="link-not-found-home">
        {t('notFound.back')}
      </Link>
    </div>
  );
}

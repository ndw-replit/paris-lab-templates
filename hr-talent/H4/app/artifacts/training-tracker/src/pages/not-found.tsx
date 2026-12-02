import { Link } from 'wouter';
import { Compass } from 'lucide-react';
import { useT } from '@/i18n/use-t';
import { EmptyState } from '@/components/kit';

export default function NotFound() {
  const { t } = useT();
  return (
    <div className="py-16">
      <EmptyState icon={<Compass className="size-5" />} title={t('notFound.title')} body={t('notFound.body')}
        action={<Link href="/" className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground" data-testid="link-back-home">{t('notFound.back')}</Link>} />
    </div>
  );
}

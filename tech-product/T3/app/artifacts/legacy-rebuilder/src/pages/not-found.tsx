import { Link } from 'wouter';
import { Compass } from 'lucide-react';
import { useT } from '@/i18n/translations';
import { EmptyState } from '@/components/common';

export default function NotFound() {
  const { t } = useT();
  return (
    <div className="rounded-lg border border-card-border bg-card">
      <EmptyState
        icon={<Compass />}
        title={t('notFound.title')}
        body={t('notFound.body')}
        action={<Link href="/" className="text-sm font-medium text-primary hover:underline" data-testid="link-home">{t('notFound.back')}</Link>}
      />
    </div>
  );
}

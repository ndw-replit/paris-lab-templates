import { Link } from 'wouter';
import { Compass } from 'lucide-react';
import { EmptyState } from '@/components/common';
import { useI18n } from '@/i18n';

export default function NotFound() {
  const i18n = useI18n();
  return (
    <div className="rise-in rounded-lg border border-card-border bg-card shadow-xs">
      <EmptyState
        icon={Compass}
        title={i18n.t('notFound.title')}
        body={i18n.t('notFound.body')}
        action={<Link href="/" className="text-[13px] font-medium text-primary hover:underline" data-testid="link-home">{i18n.t('notFound.back')}</Link>}
      />
    </div>
  );
}

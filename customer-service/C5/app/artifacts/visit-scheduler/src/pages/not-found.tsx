import { Link } from 'wouter';
import { Compass } from 'lucide-react';
import { useT } from '@/i18n';
import { EmptyState } from '@/components/app/common';

export default function NotFound() {
  const t = useT();
  return (
    <div className="rounded-lg border border-dashed border-border bg-card/60">
      <EmptyState
        icon={Compass}
        title={t('nf_title')}
        body={t('nf_body')}
        action={
          <Link href="/" className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground" data-testid="link-home">
            {t('nf_back')}
          </Link>
        }
      />
    </div>
  );
}

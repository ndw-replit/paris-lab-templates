import { Link } from 'wouter';
import { Compass } from 'lucide-react';
import { useWorkspace } from '@/store/workspace';
import { EmptyState, Panel } from '@/components/common';

export default function NotFound() {
  const { t } = useWorkspace();
  return (
    <Panel>
      <EmptyState
        icon={<Compass className="h-5 w-5" />}
        title={t('not_found_title')}
        body={t('not_found_body')}
        action={<Link href="/" className="text-sm font-medium text-primary underline-offset-4 hover:underline">{t('go_overview')}</Link>}
      />
    </Panel>
  );
}

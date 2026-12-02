import { Link } from 'wouter';
import { Compass } from 'lucide-react';
import { useT } from '@/i18n';
import { EmptyState, Panel } from '@/components/kit';

export default function NotFound() {
  const t = useT();
  return (
    <Panel className="mx-auto mt-10 max-w-xl">
      <EmptyState
        icon={<Compass className="h-5 w-5" />}
        title={t.notFound.title}
        body={t.notFound.body}
        action={
          <Link href="/" className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground" data-testid="link-home">
            {t.notFound.back}
          </Link>
        }
      />
    </Panel>
  );
}

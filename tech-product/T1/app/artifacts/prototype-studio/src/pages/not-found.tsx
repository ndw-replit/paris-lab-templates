import { Link } from 'wouter';
import { Compass } from 'lucide-react';
import { EmptyState } from '@/components/kit';
import { useT } from '@/i18n/use-t';

export default function NotFound() {
  const { t } = useT();
  return (
    <div className="panel mx-auto mt-10 max-w-lg">
      <EmptyState
        icon={Compass}
        title={t.notFound.title}
        hint={t.notFound.body}
        action={<Link href="/" className="text-[13px] font-medium text-primary hover:underline" data-testid="link-not-found-home">{t.notFound.home}</Link>}
      />
    </div>
  );
}

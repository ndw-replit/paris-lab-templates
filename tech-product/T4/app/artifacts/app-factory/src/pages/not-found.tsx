import { Link } from 'wouter';
import { Compass } from 'lucide-react';
import { useApp } from '@/store/store';
import { EmptyState } from '@/components/common';

export default function NotFound() {
  const { t } = useApp();
  return (
    <EmptyState
      icon={Compass}
      title={t.errors.notFoundTitle}
      body={t.errors.notFoundBody}
      action={
        <Link href="/" className="text-[12.5px] font-medium text-primary hover:underline" data-testid="link-home">
          {t.errors.backHome}
        </Link>
      }
    />
  );
}

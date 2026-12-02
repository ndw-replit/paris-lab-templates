import { Link } from 'wouter';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/common/empty-state';
import { useI18n } from '@/i18n';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <EmptyState icon={Compass} title={t('notFound.title')} body={t('notFound.body')} action={<Button asChild size="sm"><Link href="/">{t('notFound.back')}</Link></Button>} />
  );
}

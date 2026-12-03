import { Link } from 'wouter';
import { PageHeader } from '@/components/page-header';
import { useI18n } from '@/i18n/i18n';
export default function NotFound() {
  const { t } = useI18n();
  return <><PageHeader title={t('notFound.title')} description={t('notFound.body')} /><Link href="/" className="text-sm text-primary underline">{t('notFound.back')}</Link></>;
}

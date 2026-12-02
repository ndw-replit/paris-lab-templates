import { Link } from 'wouter';
import { Compass } from 'lucide-react';
import { useLanguage } from '@/i18n/language';

export default function NotFound() {
  const { t } = useLanguage();
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center text-center">
      <div className="tabular text-[64px] font-semibold leading-none tracking-tight text-primary/15">404</div>
      <Compass className="-mt-6 size-8 text-primary" />
      <h1 className="mt-4 text-lg font-semibold">{t('nf.title')}</h1>
      <p className="mt-1 text-[13px] text-muted-foreground">{t('nf.body')}</p>
      <Link href="/" className="mt-5 rounded-md bg-primary px-3.5 py-2 text-[13px] font-medium text-primary-foreground" data-testid="link-home">{t('nf.back')}</Link>
    </div>
  );
}

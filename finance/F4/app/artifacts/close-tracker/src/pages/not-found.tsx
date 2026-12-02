import { Link } from 'wouter';
import { Compass } from 'lucide-react';
import { useStore } from '@/state/store';

export default function NotFound() {
  const { t } = useStore();
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="max-w-md text-center rise">
        <p className="font-mono text-[64px] font-semibold leading-none text-primary/15">404</p>
        <div className="mx-auto -mt-6 flex h-12 w-12 items-center justify-center rounded-full bg-accent/30 text-primary">
          <Compass className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-primary">{t('nf.title')}</h1>
        <p className="mt-2 text-[13px] text-muted-foreground">{t('nf.body')}</p>
        <Link href="/" className="mt-5 inline-flex h-8 items-center rounded-md bg-primary px-3 text-[12px] font-medium text-primary-foreground" data-testid="link-home">
          {t('nf.back')}
        </Link>
      </div>
    </div>
  );
}

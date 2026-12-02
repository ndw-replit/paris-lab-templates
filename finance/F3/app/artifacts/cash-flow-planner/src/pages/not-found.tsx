import { Link } from 'wouter';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useT } from '@/i18n';

export default function NotFound() {
  const { t } = useT();
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="rise max-w-md rounded-lg border border-card-border bg-card px-8 py-10 text-center">
        <div className="num text-[44px] font-semibold tracking-tight text-primary/20">404</div>
        <Compass className="mx-auto -mt-2 h-6 w-6 text-accent" />
        <h1 className="mt-3 text-[16px] font-semibold text-primary">{t('notFound.title')}</h1>
        <p className="mt-1 text-[12.5px] text-muted-foreground">{t('notFound.body')}</p>
        <Button asChild size="sm" className="mt-5" data-testid="button-back-home"><Link href="/">{t('notFound.back')}</Link></Button>
      </div>
    </div>
  );
}

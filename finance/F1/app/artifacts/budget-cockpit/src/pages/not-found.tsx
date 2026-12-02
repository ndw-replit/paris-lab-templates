import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowLeft, Compass } from 'lucide-react';
import { useI18n } from '@/i18n';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[70dvh] items-center justify-center">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative w-full max-w-lg overflow-hidden rounded-xl border bg-card px-8 py-10 text-center">
        <div className="pointer-events-none absolute inset-0 ledger-lines opacity-70" />
        <div className="relative">
          <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-full border bg-background">
            <Compass className="h-6 w-6 text-primary" strokeWidth={1.6} />
          </div>
          <div className="font-mono text-[12px] tracking-[0.2em] text-muted-foreground">404 · {t('notFound.code')}</div>
          <h1 className="mt-2 text-[22px] font-semibold tracking-[-0.015em]">{t('notFound.title')}</h1>
          <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-muted-foreground">{t('notFound.desc')}</p>
          <div className="mt-6 flex justify-center gap-2">
            <Link href="/" className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-[13px] font-medium text-primary-foreground" data-testid="link-404-home">
              <ArrowLeft className="h-4 w-4" /> {t('notFound.home')}
            </Link>
            <Link href="/approvals" className="inline-flex h-9 items-center rounded-md border px-4 text-[13px] font-medium hover:bg-muted" data-testid="link-404-approvals">
              {t('nav.approvals')}
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

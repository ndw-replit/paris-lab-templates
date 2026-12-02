import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { EmptyState } from '@/components/common';
import { Shell } from '@/components/shell';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useT } from '@/i18n/translations';
import Admin from '@/pages/admin';
import AuditTrail from '@/pages/audit';
import Lines from '@/pages/lines';
import Overview from '@/pages/overview';
import ReviewQueue from '@/pages/review';
import { WorkspaceProvider } from '@/store/workspace';
import { Compass } from 'lucide-react';

const queryClient = new QueryClient();

function Missing() {
  const t = useT();
  return (
    <EmptyState icon={Compass} title={t('notFound.title')} body={t('notFound.body')}>
      <Link href="/" className="text-sm font-medium text-primary underline-offset-4 hover:underline">{t('notFound.back')}</Link>
    </EmptyState>
  );
}

function Router() {
  const [location] = useLocation();
  return (
    <RoutedErrorBoundary>
      <AnimatePresence mode="wait">
        <motion.div key={location} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18, ease: 'easeOut' }}>
          <Switch>
            <Route path="/" component={Overview} />
            <Route path="/lines" component={Lines} />
            <Route path="/review" component={ReviewQueue} />
            <Route path="/audit" component={AuditTrail} />
            <Route path="/admin" component={Admin} />
            <Route component={Missing} />
          </Switch>
        </motion.div>
      </AnimatePresence>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WorkspaceProvider>
        <TooltipProvider delayDuration={200}>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Shell>
              <Router />
            </Shell>
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </WorkspaceProvider>
    </QueryClientProvider>
  );
}

export default App;

import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { Compass } from 'lucide-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { applyBrand } from '@/lib/theme';
import { I18nProvider, useI18n } from '@/i18n/i18n';
import { StoreProvider } from '@/store/store';
import { AppShell } from '@/components/layout/app-shell';
import { EmptyState } from '@/components/common';
import Overview from '@/pages/overview';
import CustomerDesk from '@/pages/customer-desk';
import HelpContent from '@/pages/help-content';
import ReviewQueue from '@/pages/review-queue';
import AuditTrail from '@/pages/audit-trail';
import Admin from '@/pages/admin';

applyBrand();

const queryClient = new QueryClient();

function NotFoundPage() {
  const { t } = useI18n();
  return (
    <EmptyState
      icon={Compass}
      title={t.notFound.title}
      body={t.notFound.body}
      action={<Link href="/" className="text-sm font-medium text-primary underline-offset-4 hover:underline">{t.notFound.back}</Link>}
    />
  );
}

function Router() {
  return (
    <AppShell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={Overview} />
          <Route path="/customer-desk" component={CustomerDesk} />
          <Route path="/help-content" component={HelpContent} />
          <Route path="/review-queue" component={ReviewQueue} />
          <Route path="/audit-trail" component={AuditTrail} />
          <Route path="/admin" component={Admin} />
          <Route component={NotFoundPage} />
        </Switch>
      </RoutedErrorBoundary>
    </AppShell>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <StoreProvider>
          <TooltipProvider delayDuration={150}>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
              <Router />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </StoreProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}

export default App;

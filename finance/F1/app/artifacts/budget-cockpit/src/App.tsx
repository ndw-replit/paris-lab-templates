import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { I18nProvider } from '@/i18n';
import { StoreProvider } from '@/lib/store';
import { AppShell } from '@/components/app-shell';
import NotFound from '@/pages/not-found';
import Overview from '@/pages/overview';
import CostCentres from '@/pages/cost-centres';
import CostCentreDetail from '@/pages/cost-centre-detail';
import Forecast from '@/pages/forecast';
import Approvals from '@/pages/approvals';
import Audit from '@/pages/audit';
import Admin from '@/pages/admin';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });

function Router() {
  return (
    <AppShell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={Overview} />
          <Route path="/cost-centres" component={CostCentres} />
          <Route path="/cost-centres/:id" component={CostCentreDetail} />
          <Route path="/forecast" component={Forecast} />
          <Route path="/approvals" component={Approvals} />
          <Route path="/audit" component={Audit} />
          <Route path="/admin" component={Admin} />
          <Route component={NotFound} />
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

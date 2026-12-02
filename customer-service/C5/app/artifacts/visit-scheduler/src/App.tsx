import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { StoreProvider } from '@/domain/store';
import { AppShell } from '@/components/app/shell';
import NotFound from '@/pages/not-found';
import OverviewPage from '@/pages/overview';
import RequestsPage from '@/pages/requests';
import SchedulePage from '@/pages/schedule';
import ApprovalsPage from '@/pages/approvals';
import AuditPage from '@/pages/audit';
import AdminPage from '@/pages/admin';

const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });

function Router() {
  return (
    <AppShell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={OverviewPage} />
          <Route path="/requests" component={RequestsPage} />
          <Route path="/schedule" component={SchedulePage} />
          <Route path="/approvals" component={ApprovalsPage} />
          <Route path="/audit" component={AuditPage} />
          <Route path="/admin" component={AdminPage} />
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
      <StoreProvider>
        <TooltipProvider delayDuration={150}>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </StoreProvider>
    </QueryClientProvider>
  );
}

export default App;

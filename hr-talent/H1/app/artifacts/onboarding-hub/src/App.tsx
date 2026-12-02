import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { I18nProvider } from '@/i18n';
import { WorkspaceProvider } from '@/state/store';
import { AppShell } from '@/components/layout/app-shell';
import Overview from '@/pages/overview';
import Starters from '@/pages/starters';
import Planner from '@/pages/planner';
import Audit from '@/pages/audit';
import Admin from '@/pages/admin';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });

function Router() {
  return (
    <AppShell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={Overview} />
          <Route path="/starters" component={Starters} />
          <Route path="/planner" component={Planner} />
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
        <WorkspaceProvider>
          <TooltipProvider delayDuration={150}>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
              <Router />
            </WouterRouter>
            <Toaster position="bottom-right" richColors closeButton />
          </TooltipProvider>
        </WorkspaceProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}

export default App;

import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Shell } from '@/components/shell';
import { LanguageProvider } from '@/i18n/language';
import { StoreProvider } from '@/store/store';
import { UiProvider } from '@/store/ui';
import Overview from '@/pages/overview';
import Queues from '@/pages/queues';
import Planner from '@/pages/planner';
import Approvals from '@/pages/approvals';
import Audit from '@/pages/audit';
import Admin from '@/pages/admin';
import NotFound from '@/pages/not-found';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient();

function Router() {
  return (
    <Shell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={Overview} />
          <Route path="/queues" component={Queues} />
          <Route path="/planner" component={Planner} />
          <Route path="/approvals" component={Approvals} />
          <Route path="/audit" component={Audit} />
          <Route path="/admin" component={Admin} />
          <Route component={NotFound} />
        </Switch>
      </RoutedErrorBoundary>
    </Shell>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <StoreProvider>
          <UiProvider>
            <TooltipProvider delayDuration={150}>
              <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
                <Router />
              </WouterRouter>
              <Toaster />
            </TooltipProvider>
          </UiProvider>
        </StoreProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;

import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { Toaster } from 'sonner';
import { ErrorBoundary } from '@/components/error-boundary';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppShell } from '@/components/app-shell';
import { StoreProvider, UiProvider } from '@/state/store';
import { applyBrandTheme } from '@/lib/theme';
import NotFound from '@/pages/not-found';
import Overview from '@/pages/overview';
import CalendarPage from '@/pages/calendar';
import BriefPage from '@/pages/brief';
import AuditPage from '@/pages/audit';
import AdminPage from '@/pages/admin';

applyBrandTheme();

const queryClient = new QueryClient();

function Router() {
  return (
    <AppShell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={Overview} />
          <Route path="/calendar" component={CalendarPage} />
          <Route path="/brief" component={BriefPage} />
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
            <UiProvider>
              <Router />
            </UiProvider>
          </WouterRouter>
          <Toaster
            position="bottom-right"
            toastOptions={{
              classNames: {
                toast: 'bg-card border border-card-border text-foreground shadow-lg font-sans',
                description: 'text-muted-foreground',
              },
            }}
          />
        </TooltipProvider>
      </StoreProvider>
    </QueryClientProvider>
  );
}

export default App;

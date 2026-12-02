import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { WorkspaceProvider } from '@/store/workspace';
import { LanguageProvider } from '@/i18n/language';
import { AppShell } from '@/components/app-shell';
import { applyBrandTheme } from '@/lib/theme';
import Overview from '@/pages/overview';
import InboxPage from '@/pages/inbox';
import QueuePage from '@/pages/queue';
import AuditPage from '@/pages/audit';
import AdminPage from '@/pages/admin';
import NotFound from '@/pages/not-found';

applyBrandTheme();

const queryClient = new QueryClient();

function Router() {
  return (
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={Overview} />
        <Route path="/inbox" component={InboxPage} />
        <Route path="/queue" component={QueuePage} />
        <Route path="/audit" component={AuditPage} />
        <Route path="/admin" component={AdminPage} />
        <Route component={NotFound} />
      </Switch>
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
        <LanguageProvider>
          <TooltipProvider delayDuration={200}>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
              <AppShell>
                <Router />
              </AppShell>
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </LanguageProvider>
      </WorkspaceProvider>
    </QueryClientProvider>
  );
}

export default App;

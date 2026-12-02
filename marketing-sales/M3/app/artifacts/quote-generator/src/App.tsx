import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppShell } from '@/components/app-shell';
import { I18nProvider } from '@/i18n';
import { WorkspaceProvider } from '@/store/workspace';
import NotFound from '@/pages/not-found';
import OverviewPage from '@/pages/overview';
import QuotesPage from '@/pages/quotes';
import BuilderPage from '@/pages/builder';
import ApprovalsPage from '@/pages/approvals';
import AuditPage from '@/pages/audit';
import AdminPage from '@/pages/admin';
import PrintPage from '@/pages/print';

const queryClient = new QueryClient();

function ShellRoutes() {
  return (
    <AppShell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={OverviewPage} />
          <Route path="/quotes" component={QuotesPage} />
          <Route path="/builder" component={BuilderPage} />
          <Route path="/builder/:quoteId" component={BuilderPage} />
          <Route path="/approvals" component={ApprovalsPage} />
          <Route path="/audit" component={AuditPage} />
          <Route path="/admin" component={AdminPage} />
          <Route component={NotFound} />
        </Switch>
      </RoutedErrorBoundary>
    </AppShell>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/quotes/:quoteId/print/:version">
        <RoutedErrorBoundary>
          <PrintPage />
        </RoutedErrorBoundary>
      </Route>
      <Route>
        <ShellRoutes />
      </Route>
    </Switch>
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
          <TooltipProvider delayDuration={200}>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
              <Router />
            </WouterRouter>
            <Toaster
              position="bottom-right"
              toastOptions={{
                classNames: {
                  toast: '!bg-card !border-card-border !text-foreground !shadow-lg !font-sans',
                  title: '!text-primary !font-semibold !text-[13px]',
                  description: '!text-muted-foreground !text-[12px]',
                  success: '[&_[data-icon]]:!text-[hsl(var(--success))]',
                },
              }}
            />
          </TooltipProvider>
        </WorkspaceProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}

export default App;

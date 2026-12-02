import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { WorkspaceProvider } from '@/store/workspace';
import { AppShell } from '@/components/app-shell';
import NotFound from '@/pages/not-found';
import OverviewPage from '@/pages/overview';
import DocumentsPage from '@/pages/documents';
import DocumentDetailPage from '@/pages/document-detail';
import TrackerPage from '@/pages/tracker';
import ReviewPage from '@/pages/review';
import AuditPage from '@/pages/audit';
import AdminPage from '@/pages/admin';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient();

function Router() {
  return (
    <AppShell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={OverviewPage} />
          <Route path="/documents" component={DocumentsPage} />
          <Route path="/documents/:id" component={DocumentDetailPage} />
          <Route path="/tracker" component={TrackerPage} />
          <Route path="/review" component={ReviewPage} />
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
      <WorkspaceProvider>
        <TooltipProvider delayDuration={150}>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </WorkspaceProvider>
    </QueryClientProvider>
  );
}

export default App;

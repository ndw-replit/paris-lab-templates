import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { Toaster } from 'sonner';
import { ErrorBoundary } from '@/components/error-boundary';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppShell } from '@/components/app-shell';
import { WorkspaceProvider } from '@/lib/store';
import OverviewPage from '@/pages/overview';
import FeedbackPage from '@/pages/feedback';
import BookingPage from '@/pages/booking';
import BriefPage from '@/pages/brief';
import AuditPage from '@/pages/audit';
import AdminPage from '@/pages/admin';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();

function Router() {
  return (
    <AppShell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={OverviewPage} />
          <Route path="/feedback" component={FeedbackPage} />
          <Route path="/booking" component={BookingPage} />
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
      <WorkspaceProvider>
        <TooltipProvider delayDuration={150}>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Router />
          </WouterRouter>
          <Toaster
            position="bottom-right"
            closeButton
            duration={3200}
            toastOptions={{
              classNames: {
                toast: 'font-sans !bg-card !border-border !text-foreground !text-[13px] !shadow-[0_10px_30px_-12px_hsl(var(--primary)/0.35)]',
                description: '!text-muted-foreground',
              },
            }}
          />
        </TooltipProvider>
      </WorkspaceProvider>
    </QueryClientProvider>
  );
}

export default App;

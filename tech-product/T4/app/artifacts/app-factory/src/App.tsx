import { useEffect, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import Overview from '@/pages/overview';
import InventoryPage from '@/pages/inventory';
import QueuePage from '@/pages/queue';
import HoursPage from '@/pages/hours';
import AuditPage from '@/pages/audit';
import AdminPage from '@/pages/admin';
import { AppShell } from '@/components/shell';
import { AppProvider, useApp } from '@/store/store';
import { applyBrand } from '@/lib/theme';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });

function Router() {
  return (
    <AppShell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={Overview} />
          <Route path="/inventory" component={InventoryPage} />
          <Route path="/queue" component={QueuePage} />
          <Route path="/hours" component={HoursPage} />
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

function LangSync() {
  const { lang } = useApp();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return null;
}

applyBrand();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <TooltipProvider>
          <LangSync />
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AppProvider>
    </QueryClientProvider>
  );
}

export default App;

import { useEffect, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import Audit from '@/pages/audit';
import Admin from '@/pages/admin';
import { CostPlanner, Rates, Decisions } from '@/pages/cost-workspace';
import { AppShell } from '@/components/layout/app-shell';
import { brand } from '@/config/brand';
import { useT } from '@/i18n/i18n';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient();

function Router() {
  return (
    <AppShell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={CostPlanner} />
          <Route path="/rates" component={Rates} />
          <Route path="/decisions" component={Decisions} />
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

function LangSync() {
  const { lang, t } = useT();
  useEffect(() => { document.documentElement.lang = lang; document.title = `${t.appName} · ${brand.companyName}`; }, [lang, t]);
  return null;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={150}>
        <LangSync />
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

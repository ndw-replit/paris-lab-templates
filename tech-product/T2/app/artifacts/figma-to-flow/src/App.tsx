import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import Overview from '@/pages/overview';
import BookingFlow from '@/pages/booking-flow';
import Readiness from '@/pages/readiness';
import Research from '@/pages/research';
import Audit from '@/pages/audit';
import Admin from '@/pages/admin';
import { Shell } from '@/components/shell';
import { applyBrand } from '@/lib/theme';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';

applyBrand();

const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });

function Router() {
  return (
    <Shell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={Overview} />
          <Route path="/booking-flow" component={BookingFlow} />
          <Route path="/readiness" component={Readiness} />
          <Route path="/research" component={Research} />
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
      <TooltipProvider delayDuration={200}>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

import { type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { Route, Switch, useLocation, Router as WouterRouter } from "wouter";
import { ErrorBoundary } from "@/components/error-boundary";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppShell } from "@/components/shell";
import { I18nProvider } from "@/i18n";
import { StoreProvider } from "@/lib/store";
import Overview from "@/pages/overview";
import Tickets from "@/pages/tickets";
import Problems from "@/pages/problems";
import ProblemDetail from "@/pages/problem-detail";
import Approvals from "@/pages/approvals";
import Audit from "@/pages/audit";
import Admin from "@/pages/admin";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <AppShell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={Overview} />
          <Route path="/tickets" component={Tickets} />
          <Route path="/problems" component={Problems} />
          <Route path="/problems/:id" component={ProblemDetail} />
          <Route path="/approvals" component={Approvals} />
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
        <StoreProvider>
          <TooltipProvider delayDuration={150}>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
            <Toaster position="bottom-right" richColors={false} closeButton
              toastOptions={{ classNames: { toast: "!bg-card !border-border !text-foreground !font-sans !shadow-lg", description: "!text-muted-foreground" } }} />
          </TooltipProvider>
        </StoreProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}

export default App;

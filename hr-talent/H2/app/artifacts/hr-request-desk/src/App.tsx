import { type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Route, Switch, useLocation, Router as WouterRouter } from "wouter";
import { ErrorBoundary } from "@/components/error-boundary";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/i18n/context";
import { StoreProvider } from "@/lib/store";
import { DrawerProvider } from "@/components/drawer-context";
import { AppShell } from "@/components/shell/app-shell";
import Overview from "@/pages/overview";
import Requests from "@/pages/requests";
import RoutingBoard from "@/pages/routing";
import AuditTrail from "@/pages/audit";
import Admin from "@/pages/admin";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <AppShell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={Overview} />
          <Route path="/requests" component={Requests} />
          <Route path="/routing" component={RoutingBoard} />
          <Route path="/audit" component={AuditTrail} />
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
      <LanguageProvider>
        <StoreProvider>
          <TooltipProvider delayDuration={150}>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <DrawerProvider>
                <Router />
              </DrawerProvider>
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </StoreProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;

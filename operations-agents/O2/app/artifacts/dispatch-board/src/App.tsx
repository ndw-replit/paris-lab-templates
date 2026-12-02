import { useEffect, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { Route, Switch, useLocation, Router as WouterRouter } from "wouter";
import { ErrorBoundary } from "@/components/error-boundary";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppShell } from "@/components/app-shell";
import { applyBrand } from "@/config/brand";
import { useAppState } from "@/store";
import Overview from "@/pages/overview";
import Board from "@/pages/board";
import Resources from "@/pages/resources";
import Fixes from "@/pages/fixes";
import Audit from "@/pages/audit";
import Admin from "@/pages/admin";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();
applyBrand();

function Router() {
  return (
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={Overview} />
        <Route path="/board" component={Board} />
        <Route path="/resources" component={Resources} />
        <Route path="/fixes" component={Fixes} />
        <Route path="/audit" component={Audit} />
        <Route path="/admin" component={Admin} />
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function LangSync() {
  const { lang } = useAppState();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return null;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={250}>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <LangSync />
          <AppShell>
            <Router />
          </AppShell>
        </WouterRouter>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: { fontFamily: "Inter, sans-serif", fontSize: 13, background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", color: "hsl(var(--foreground))" },
          }}
          richColors
          closeButton
        />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

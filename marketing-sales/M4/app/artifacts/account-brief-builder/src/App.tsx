import { useEffect, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import Overview from '@/pages/overview';
import Accounts from '@/pages/accounts';
import AccountDetail from '@/pages/account-detail';
import Briefs from '@/pages/briefs';
import Meetings from '@/pages/meetings';
import Audit from '@/pages/audit';
import Admin from '@/pages/admin';
import { AppShell } from '@/components/app-shell';
import { EvidenceProvider } from '@/components/evidence';
import { I18nProvider, useI18n } from '@/i18n/i18n';
import { WorkspaceProvider } from '@/store/workspace';
import { brand } from '@/config/brand';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient();

function Router() {
  return (
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={Overview} />
        <Route path="/accounts" component={Accounts} />
        <Route path="/accounts/:id" component={AccountDetail} />
        <Route path="/briefs" component={Briefs} />
        <Route path="/meetings" component={Meetings} />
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

function DocumentTitle() {
  const { t, lang } = useI18n();
  const [location] = useLocation();
  useEffect(() => {
    const seg = location.split('/')[1] ?? '';
    const map: Record<string, Parameters<typeof t>[0]> = {
      '': 'nav.overview',
      accounts: 'nav.accounts',
      briefs: 'nav.briefs',
      meetings: 'nav.meetings',
      audit: 'nav.audit',
      admin: 'nav.admin',
    };
    const k = map[seg];
    document.title = `${k ? t(k) + ' · ' : ''}${brand.productName} · ${brand.companyName}`;
    document.documentElement.lang = lang;
  }, [location, t, lang]);
  return null;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <WorkspaceProvider>
          <TooltipProvider delayDuration={200}>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
              <EvidenceProvider>
                <DocumentTitle />
                <AppShell>
                  <Router />
                </AppShell>
              </EvidenceProvider>
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </WorkspaceProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}

export default App;

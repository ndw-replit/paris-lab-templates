import { createRoot } from 'react-dom/client';

import App from './App';
import { ErrorBoundary } from '@/components/error-boundary';
import { applyBrandTheme } from '@/config/theme';
import { I18nProvider } from '@/i18n/I18nProvider';
import { WorkspaceProvider } from '@/state/workspace';

import './index.css';

// Brand colours, font and page title come from src/config/brand.ts.
applyBrandTheme();

createRoot(document.getElementById('root')!, {
  // Keeps caught errors off reportError(), which would raise the dev overlay.
  onCaughtError: (error, errorInfo) => {
    console.error(error, errorInfo.componentStack);
  },
}).render(
  <ErrorBoundary>
    <I18nProvider>
      <WorkspaceProvider>
        <App />
      </WorkspaceProvider>
    </I18nProvider>
  </ErrorBoundary>,
);

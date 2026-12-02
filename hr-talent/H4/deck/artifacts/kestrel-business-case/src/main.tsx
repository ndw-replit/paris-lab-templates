import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Router } from 'wouter';

import { installFileDragGuard } from './.sdm/fileDragGuard';
import App from './App';
import { brand } from './brand';

import './index.css';

installFileDragGuard();

const rootStyle = document.documentElement.style;
rootStyle.setProperty('--slide-primary', brand.colors.primary);
rootStyle.setProperty('--slide-accent', brand.colors.accent);
rootStyle.setProperty('--slide-bg', brand.colors.bg);
rootStyle.setProperty('--slide-text', brand.colors.text);
rootStyle.setProperty('--slide-muted', brand.colors.muted);
rootStyle.setProperty('--slide-line', brand.colors.line);
rootStyle.setProperty('--font-display-family', `'${brand.fontFamily}', system-ui, sans-serif`);
rootStyle.setProperty('--font-body-family', `'${brand.fontFamily}', system-ui, sans-serif`);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <App />
    </Router>
  </StrictMode>,
);

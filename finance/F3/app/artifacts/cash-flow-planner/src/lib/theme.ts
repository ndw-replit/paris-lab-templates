import { brand } from '@/config/brand';

/** Convert "#RRGGBB" to the "H S% L%" triplet format used by the CSS variables in index.css. */
export function hexToHslTriplet(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
    }
    h /= 6;
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

/**
 * Push the brand colours from src/config/brand.ts into the CSS variables that the
 * theme (index.css) and all components use. Called once at startup in main.tsx.
 * Sets: --primary, --accent, --background, --brand-primary, --brand-accent, --brand-background,
 * --sidebar-primary, --ring, --chart-1 (primary) and --chart-2 (accent).
 */
export function applyBrandTheme(): void {
  const root = document.documentElement;
  const primary = hexToHslTriplet(brand.colors.primary);
  const accent = hexToHslTriplet(brand.colors.accent);
  const background = hexToHslTriplet(brand.colors.background);
  root.style.setProperty('--primary', primary);
  root.style.setProperty('--brand-primary', primary);
  root.style.setProperty('--sidebar-primary', primary);
  root.style.setProperty('--ring', primary);
  root.style.setProperty('--chart-1', primary);
  root.style.setProperty('--accent', accent);
  root.style.setProperty('--brand-accent', accent);
  root.style.setProperty('--chart-2', accent);
  root.style.setProperty('--background', background);
  root.style.setProperty('--brand-background', background);
  root.style.setProperty('--app-font-sans', `'${brand.fontFamily}', sans-serif`);
  document.title = `${brand.appName} · ${brand.companyName}`;
}

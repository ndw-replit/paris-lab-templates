import { brand } from './brand';

/** Convert #RRGGBB to the "H S% L%" triplet format used by the theme variables. */
export function hexToHslTriplet(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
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
    h *= 60;
  }
  return `${h.toFixed(1)} ${(s * 100).toFixed(1)}% ${(l * 100).toFixed(1)}%`;
}

/** Perceived luminance (0..1) to choose readable foreground colours. */
function luminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/**
 * Applies the brand colours from `brand.ts` to the CSS theme variables and
 * sets the document title / language. Called once in main.tsx before render.
 * Brand-driven variables: --primary, --primary-foreground, --accent,
 * --accent-foreground, --background, --ring, --sidebar, --sidebar-foreground,
 * --sidebar-primary, --sidebar-primary-foreground, --sidebar-ring, --brand-*.
 */
export function applyBrandTheme(): void {
  const root = document.documentElement;
  const { primary, accent, background } = brand.colors;
  const primaryFg = luminance(primary) > 0.6 ? '222 47% 11%' : '0 0% 100%';
  const accentFg = luminance(accent) > 0.6 ? hexToHslTriplet(primary) : '0 0% 100%';

  root.style.setProperty('--primary', hexToHslTriplet(primary));
  root.style.setProperty('--primary-foreground', primaryFg);
  root.style.setProperty('--accent', hexToHslTriplet(accent));
  root.style.setProperty('--accent-foreground', accentFg);
  root.style.setProperty('--background', hexToHslTriplet(background));
  root.style.setProperty('--ring', hexToHslTriplet(primary));
  root.style.setProperty('--sidebar', hexToHslTriplet(primary));
  root.style.setProperty('--sidebar-foreground', primaryFg);
  root.style.setProperty('--sidebar-primary', hexToHslTriplet(accent));
  root.style.setProperty('--sidebar-primary-foreground', accentFg);
  root.style.setProperty('--sidebar-ring', hexToHslTriplet(accent));
  // Raw hex values for places that need them (charts, QR codes, print CSS).
  root.style.setProperty('--brand-primary', primary);
  root.style.setProperty('--brand-accent', accent);
  root.style.setProperty('--brand-background', background);
  root.style.setProperty('--app-font-sans', `'${brand.fontFamily}', sans-serif`);
}

import { brand } from './brand';

/** Converts #RRGGBB to the "H S% L%" triplet format used by the CSS tokens. */
export function hexToHslTriplet(hex: string): string {
  const { h, s, l } = hexToHsl(hex);
  return `${round(h)} ${round(s)}% ${round(l)}%`;
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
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
  return { h, s: s * 100, l: l * 100 };
}

function round(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Picks a readable foreground (near-black or white) for a given background. */
function contrastTriplet(hex: string): string {
  const { l } = hexToHsl(hex);
  return l > 60 ? '215 45% 14%' : '0 0% 100%';
}

/**
 * Injects the brand colours from config/brand.ts as CSS variables on <html>.
 * Inline styles on the root element override the defaults in index.css,
 * so changing brand.ts is enough to rebrand every screen.
 */
export function applyBrandTheme(): void {
  const root = document.documentElement;
  const { primary, accent, background } = brand.colors;
  const vars: Record<string, string> = {
    '--primary': hexToHslTriplet(primary),
    '--primary-foreground': contrastTriplet(primary),
    '--accent': hexToHslTriplet(accent),
    '--accent-foreground': contrastTriplet(accent),
    '--background': hexToHslTriplet(background),
    '--ring': hexToHslTriplet(primary),
    '--sidebar': hexToHslTriplet(primary),
    '--sidebar-foreground': contrastTriplet(primary),
    '--sidebar-primary': hexToHslTriplet(accent),
    '--sidebar-primary-foreground': contrastTriplet(accent),
    '--sidebar-ring': hexToHslTriplet(accent),
    '--chart-1': hexToHslTriplet(primary),
    '--chart-2': hexToHslTriplet(accent),
    '--brand-primary': primary,
    '--brand-accent': accent,
    '--brand-background': background,
  };
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  root.style.setProperty('--app-font-sans', `'${brand.fontFamily}', sans-serif`);
  document.title = `${brand.productName} · ${brand.companyName}`;
}

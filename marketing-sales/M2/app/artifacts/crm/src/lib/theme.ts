import { brand } from '@/config/brand';

type Hsl = { h: number; s: number; l: number };

export function hexToHsl(hex: string): Hsl {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Math.round(n)));
const tri = (h: number, s: number, l: number) => `${h} ${clamp(s)}% ${clamp(l)}%`;

/** Converts the brand colours to HSL triplets and sets the theme variables. */
export function applyBrandTheme() {
  const p = hexToHsl(brand.colors.primary);
  const a = hexToHsl(brand.colors.accent);
  const bg = hexToHsl(brand.colors.background);
  const vars: Record<string, string> = {
    '--primary': tri(p.h, p.s, p.l),
    '--primary-foreground': tri(bg.h, bg.s, 98),
    '--accent': tri(a.h, a.s, a.l),
    '--accent-foreground': tri(p.h, p.s, Math.min(p.l, 20)),
    '--background': tri(bg.h, bg.s, bg.l),
    '--foreground': tri(p.h, p.s * 0.55, 15),
    '--card': tri(bg.h, bg.s, Math.min(99.4, bg.l + 3)),
    '--card-foreground': tri(p.h, p.s * 0.55, 15),
    '--card-border': tri(bg.h, Math.max(bg.s - 15, 14), 88),
    '--popover': tri(bg.h, bg.s, Math.min(99.4, bg.l + 3)),
    '--popover-foreground': tri(p.h, p.s * 0.55, 15),
    '--popover-border': tri(bg.h, Math.max(bg.s - 15, 14), 86),
    '--border': tri(bg.h, Math.max(bg.s - 15, 14), 88),
    '--input': tri(bg.h, Math.max(bg.s - 20, 12), 82),
    '--muted': tri(bg.h, bg.s * 0.8, 93),
    '--muted-foreground': tri(p.h, 14, 42),
    '--secondary': tri(p.h, 28, 93),
    '--secondary-foreground': tri(p.h, p.s, p.l),
    '--ring': tri(p.h, p.s, p.l),
    '--primary-soft': tri(p.h, 38, 94),
    '--accent-soft': tri(a.h, a.s, 91),
    '--accent-strong': tri(a.h, a.s * 0.75, 34),
    '--sidebar': tri(p.h, p.s, p.l),
    '--sidebar-foreground': tri(bg.h, 25, 84),
    '--sidebar-border': tri(p.h, p.s, p.l + 8),
    '--sidebar-accent': tri(p.h, p.s, p.l + 7),
    '--sidebar-accent-foreground': tri(bg.h, bg.s, 98),
    '--sidebar-primary': tri(a.h, a.s, a.l),
    '--sidebar-primary-foreground': tri(p.h, p.s, Math.min(p.l, 20)),
    '--sidebar-ring': tri(a.h, a.s, a.l),
    '--chart-1': tri(p.h, p.s, p.l),
    '--chart-2': tri(a.h, a.s, a.l),
    '--chart-3': tri(p.h, p.s * 0.6, 55),
    '--chart-4': tri(a.h, a.s * 0.6, 45),
    '--chart-5': tri(p.h, 20, 76),
  };
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  root.style.setProperty('--app-font-sans', `'${brand.fontFamily}', ui-sans-serif, system-ui, sans-serif`);
  document.title = `${brand.productName} · ${brand.companyName}`;
}

/** Hex helpers for SVG charts (CSS variables are not honoured in SVG attributes). */
export const chartColors = {
  primary: brand.colors.primary,
  accent: brand.colors.accent,
  stale: '#B5523B',
  muted: '#C9CDD4',
};

import { brand } from '@/config/brand';

type HSL = { h: number; s: number; l: number };

export function hexToHsl(hex: string): HSL {
  const m = hex.replace('#', '');
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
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
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h, s: s * 100, l: l * 100 };
}

const clamp = (n: number) => Math.max(0, Math.min(100, n));
const triplet = (c: HSL, dl = 0, ds = 0) =>
  `${c.h.toFixed(1)} ${clamp(c.s + ds).toFixed(1)}% ${clamp(c.l + dl).toFixed(1)}%`;
export const hslCss = (c: HSL, dl = 0, ds = 0, a = 1) =>
  `hsl(${triplet(c, dl, ds)} / ${a})`;

export const brandHsl = {
  primary: hexToHsl(brand.colors.primary),
  accent: hexToHsl(brand.colors.accent),
  background: hexToHsl(brand.colors.background),
};

/** Chart palette derived from brand colours */
export const chartColors = {
  primary: brand.colors.primary,
  accent: brand.colors.accent,
  target: hslCss(brandHsl.background, -18, -10),
  breached: 'hsl(4 62% 46%)',
  atRisk: 'hsl(34 82% 40%)',
  onTrack: 'hsl(168 38% 32%)',
  queues: [
    brand.colors.primary,
    hslCss(brandHsl.primary, 22, -8),
    brand.colors.accent,
    hslCss(brandHsl.accent, -22, -10),
    hslCss(brandHsl.primary, 44, -18),
  ],
};

/** Apply brand palette to the shadcn theme variables at startup. */
export function applyBrandTheme() {
  const p = brandHsl.primary;
  const a = brandHsl.accent;
  const bg = brandHsl.background;
  const fg = triplet(p, -7, -10);
  const vars: Record<string, string> = {
    '--background': triplet(bg),
    '--foreground': fg,
    '--card': triplet(bg, 2),
    '--card-foreground': fg,
    '--card-border': triplet(bg, -10, -25),
    '--popover': triplet(bg, 2),
    '--popover-foreground': fg,
    '--popover-border': triplet(bg, -12, -25),
    '--border': triplet(bg, -10, -25),
    '--input': triplet(bg, -16, -28),
    '--primary': triplet(p),
    '--primary-foreground': triplet(bg, 1),
    '--ring': triplet(p),
    '--secondary': triplet(bg, -5, -17),
    '--secondary-foreground': triplet(p, -3),
    '--muted': triplet(bg, -4, -19),
    '--muted-foreground': triplet(p, 18, -36),
    '--accent': triplet(a),
    '--accent-foreground': triplet(p, -5),
    '--sidebar': triplet(p),
    '--sidebar-foreground': triplet(bg, -4, -7),
    '--sidebar-border': triplet(p, 7, -10),
    '--sidebar-accent': triplet(p, 7, -8),
    '--sidebar-accent-foreground': triplet(bg, 0),
    '--sidebar-primary': triplet(a),
    '--sidebar-primary-foreground': triplet(p, -5),
    '--sidebar-ring': triplet(a),
    '--chart-1': triplet(p),
    '--chart-2': triplet(a),
  };
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
}

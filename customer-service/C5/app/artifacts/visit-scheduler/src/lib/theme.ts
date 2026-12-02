import { brand } from '@/config/brand';

type HSL = { h: number; s: number; l: number };

function hexToHsl(hex: string): HSL {
  const v = hex.replace('#', '');
  const r = parseInt(v.slice(0, 2), 16) / 255;
  const g = parseInt(v.slice(2, 4), 16) / 255;
  const b = parseInt(v.slice(4, 6), 16) / 255;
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
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const fmt = (c: HSL, dl = 0, s?: number) => `${c.h} ${clamp(s ?? c.s)}% ${clamp(c.l + dl)}%`;

/** Derives the full theme from the three brand colours and applies it at runtime. */
export function applyBrandTheme() {
  const p = hexToHsl(brand.colors.primary);
  const a = hexToHsl(brand.colors.accent);
  const bg = hexToHsl(brand.colors.background);
  const vars: Record<string, string> = {
    '--background': fmt(bg),
    '--foreground': fmt(p, -9, p.s * 0.7),
    '--card': fmt(bg, (100 - bg.l) * 0.7),
    '--card-foreground': fmt(p, -9, p.s * 0.7),
    '--card-border': fmt(bg, -9, bg.s * 0.45),
    '--popover': fmt(bg, (100 - bg.l) * 0.75),
    '--popover-foreground': fmt(p, -9, p.s * 0.7),
    '--popover-border': fmt(bg, -10, bg.s * 0.45),
    '--border': fmt(bg, -9, bg.s * 0.45),
    '--input': fmt(bg, -14, bg.s * 0.35),
    '--primary': fmt(p),
    '--primary-foreground': fmt(bg, 1),
    '--secondary': fmt(p, 70 - p.l + 3, p.s * 0.55),
    '--secondary-foreground': fmt(p),
    '--muted': fmt(bg, -4, bg.s * 0.6),
    '--muted-foreground': fmt(p, 20, p.s * 0.35),
    '--accent': fmt(a),
    '--accent-foreground': fmt(p, -5),
    '--accent-soft': fmt(a, 92 - a.l, a.s * 0.9),
    '--accent-strong': fmt(a, -30, a.s * 0.8),
    '--ring': fmt(p, 10),
    '--primary-soft': fmt(p, 92 - p.l, p.s * 0.45),
    '--primary-mid': fmt(p, 22, p.s * 0.7),
    '--sidebar': fmt(p),
    '--sidebar-foreground': fmt(bg, -14, bg.s * 0.4),
    '--sidebar-border': fmt(p, 7),
    '--sidebar-primary': fmt(a),
    '--sidebar-primary-foreground': fmt(p, -6),
    '--sidebar-accent': fmt(p, 7),
    '--sidebar-accent-foreground': fmt(bg),
    '--sidebar-ring': fmt(a),
    '--chart-1': fmt(p),
    '--chart-2': fmt(a),
    '--chart-3': fmt(p, 28, p.s * 0.6),
    '--chart-4': fmt(a, -22),
    '--chart-5': fmt(bg, -20, bg.s * 0.4),
  };
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  document.title = `${brand.productName} · ${brand.companyName}`;
}

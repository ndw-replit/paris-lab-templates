import { brand } from '@/config/brand';

interface Hsl { h: number; s: number; l: number }

export function hexToHsl(hex: string): Hsl {
  let c = hex.replace('#', '');
  if (c.length === 3) c = c.split('').map((x) => x + x).join('');
  const r = parseInt(c.slice(0, 2), 16) / 255;
  const g = parseInt(c.slice(2, 4), 16) / 255;
  const b = parseInt(c.slice(4, 6), 16) / 255;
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

const clamp = (v: number) => Math.max(0, Math.min(100, v));
const f = (c: Hsl) => `${c.h.toFixed(1)} ${clamp(c.s).toFixed(1)}% ${clamp(c.l).toFixed(1)}%`;
const mk = (h: number, s: number, l: number): Hsl => ({ h: (h + 360) % 360, s, l });

/** Derive every theme token from brand.colors and apply on <html>. */
export function applyBrandTheme() {
  const p = hexToHsl(brand.colors.primary);
  const a = hexToHsl(brand.colors.accent);
  const b = hexToHsl(brand.colors.background);
  const fg = mk(p.h, Math.min(p.s, 40), 14);
  const card = mk(b.h, b.s, Math.min(99.3, b.l + 3));
  const vars: Record<string, string> = {
    '--background': f(b),
    '--foreground': f(fg),
    '--card': f(card),
    '--card-foreground': f(fg),
    '--card-border': f(mk(b.h, Math.min(b.s, 24), b.l - 9)),
    '--popover': f(card),
    '--popover-foreground': f(fg),
    '--popover-border': f(mk(b.h, Math.min(b.s, 24), b.l - 10)),
    '--border': f(mk(b.h, Math.min(b.s, 22), b.l - 10)),
    '--input': f(mk(b.h, Math.min(b.s, 18), b.l - 15)),
    '--primary': f(p),
    '--primary-foreground': f(mk(b.h, b.s, 98)),
    '--secondary': f(mk(p.h, 24, 92)),
    '--secondary-foreground': f(p),
    '--muted': f(mk(b.h, b.s * 0.55, b.l - 3.5)),
    '--muted-foreground': f(mk(p.h, 14, 40)),
    '--accent': f(a),
    '--accent-foreground': '0 0% 100%',
    '--accent-soft': f(mk(a.h, a.s, 92)),
    '--ring': f(p),
    '--sidebar': f(mk(p.h, p.s, Math.max(p.l - 5, 10))),
    '--sidebar-foreground': f(mk(b.h, 25, 84)),
    '--sidebar-border': f(mk(p.h, p.s * 0.8, p.l + 4)),
    '--sidebar-primary': '0 0% 100%',
    '--sidebar-primary-foreground': f(p),
    '--sidebar-accent': f(mk(p.h, p.s * 0.75, p.l + 6)),
    '--sidebar-accent-foreground': f(mk(b.h, 40, 97)),
    '--sidebar-ring': f(a),
    '--chart-1': f(p),
    '--chart-2': f(a),
    '--chart-3': f(mk(p.h, p.s * 0.55, p.l + 32)),
    '--chart-4': f(mk(a.h, a.s * 0.7, a.l - 24)),
    '--chart-5': f(mk(p.h + 150, 28, 42)),
  };
  const root = document.documentElement;
  root.style.setProperty('--app-font-sans', `'${brand.font}', ui-sans-serif, system-ui, sans-serif`);
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
}

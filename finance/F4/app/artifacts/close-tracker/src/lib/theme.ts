import { brand } from '@/config/brand';

type HSL = { h: number; s: number; l: number };

export function hexToHsl(hex: string): HSL {
  const m = hex.replace('#', '');
  const r = parseInt(m.slice(0, 2), 16) / 255;
  const g = parseInt(m.slice(2, 4), 16) / 255;
  const b = parseInt(m.slice(4, 6), 16) / 255;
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
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

const fmt = ({ h, s, l }: HSL) => `${h} ${s}% ${Math.max(0, Math.min(100, l))}%`;

export function applyBrandTheme() {
  const root = document.documentElement;
  const p = hexToHsl(brand.colors.primary);
  const a = hexToHsl(brand.colors.accent);
  const bg = hexToHsl(brand.colors.background);
  const set = (k: string, v: string) => root.style.setProperty(k, v);
  set('--primary', fmt(p));
  set('--ring', fmt(p));
  set('--accent', fmt(a));
  set('--background', fmt(bg));
  set('--card', fmt({ ...bg, l: Math.min(99, bg.l + 2.5) }));
  set('--popover', fmt({ ...bg, l: Math.min(99, bg.l + 2.5) }));
  set('--muted', fmt({ ...bg, s: Math.max(10, bg.s - 15), l: bg.l - 4 }));
  set('--secondary', fmt({ ...bg, s: Math.max(10, bg.s - 15), l: bg.l - 5 }));
  set('--border', fmt({ h: bg.h, s: Math.max(10, bg.s - 25), l: bg.l - 11 }));
  set('--input', fmt({ h: bg.h, s: Math.max(10, bg.s - 25), l: bg.l - 15 }));
  set('--sidebar', fmt({ ...p, l: Math.max(8, p.l - 6) }));
  set('--sidebar-foreground', fmt({ h: bg.h, s: 30, l: 86 }));
  set('--sidebar-border', fmt({ ...p, l: p.l + 4 }));
  set('--sidebar-primary', fmt(a));
  set('--sidebar-primary-foreground', fmt({ ...p, l: Math.max(8, p.l - 8) }));
  set('--sidebar-accent', fmt({ ...p, l: p.l + 6 }));
  set('--sidebar-accent-foreground', fmt({ h: bg.h, s: 40, l: 97 }));
  set('--sidebar-ring', fmt(a));
  set('--chart-1', fmt(p));
  set('--chart-2', fmt(a));
  set('--chart-3', fmt({ ...p, l: p.l + 30 }));
  set('--chart-4', fmt({ ...a, l: a.l - 25 }));
  set('--chart-5', fmt({ ...p, s: 20, l: 70 }));
  document.title = `${brand.appName} · ${brand.companyName}`;
}

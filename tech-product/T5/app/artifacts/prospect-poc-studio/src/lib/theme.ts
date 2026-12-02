import { branding } from '@/config/branding';

type HSL = { h: number; s: number; l: number };

export function hexToHsl(hex: string): HSL {
  const v = hex.replace('#', '');
  const full = v.length === 3 ? v.split('').map((c) => c + c).join('') : v;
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
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

const trip = ({ h, s, l }: HSL) => `${h} ${s}% ${Math.max(0, Math.min(100, l))}%`;

export function applyBranding(): void {
  const root = document.documentElement;
  const p = hexToHsl(branding.colors.primary);
  const a = hexToHsl(branding.colors.accent);
  const bg = hexToHsl(branding.colors.background);
  const set = (k: string, v: string) => root.style.setProperty(k, v);

  set('--primary', trip(p));
  set('--primary-foreground', trip({ h: bg.h, s: bg.s, l: 98 }));
  set('--ring', trip(p));
  set('--accent', trip(a));
  set('--accent-foreground', trip({ h: p.h, s: p.s, l: Math.max(10, p.l - 6) }));
  set('--accent-soft', trip({ h: a.h, s: Math.min(a.s, 70), l: 92 }));
  set('--background', trip(bg));
  set('--card', trip({ h: bg.h, s: bg.s, l: Math.min(99.5, bg.l + 2) }));
  set('--popover', trip({ h: bg.h, s: bg.s, l: Math.min(99.5, bg.l + 2) }));
  set('--muted', trip({ h: bg.h, s: Math.max(15, bg.s - 10), l: bg.l - 4 }));
  set('--secondary', trip({ h: bg.h, s: Math.max(15, bg.s - 10), l: bg.l - 5 }));
  set('--foreground', trip({ h: p.h, s: Math.min(p.s, 40), l: 14 }));
  set('--card-foreground', trip({ h: p.h, s: Math.min(p.s, 40), l: 14 }));
  set('--popover-foreground', trip({ h: p.h, s: Math.min(p.s, 40), l: 14 }));
  set('--secondary-foreground', trip({ h: p.h, s: Math.min(p.s, 40), l: 18 }));
  set('--sidebar', trip({ h: p.h, s: p.s, l: Math.max(8, p.l - 3) }));
  set('--sidebar-foreground', trip({ h: bg.h, s: 25, l: 86 }));
  set('--sidebar-border', trip({ h: p.h, s: p.s, l: p.l + 6 }));
  set('--sidebar-accent', trip({ h: p.h, s: p.s, l: p.l + 6 }));
  set('--sidebar-accent-foreground', trip({ h: bg.h, s: bg.s, l: 97 }));
  set('--sidebar-primary', trip(a));
  set('--sidebar-primary-foreground', trip({ h: p.h, s: p.s, l: 12 }));
  set('--sidebar-ring', trip(a));
  set('--chart-1', trip(p));
  set('--chart-2', trip(a));
  set('--brand-primary-hex', branding.colors.primary);
  set('--brand-accent-hex', branding.colors.accent);
  document.title = `${branding.productName} · ${branding.companyName}`;
}

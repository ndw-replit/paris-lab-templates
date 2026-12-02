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
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const v = (h: number, s: number, l: number) => `${Math.round(h)} ${Math.round(clamp(s))}% ${Math.round(clamp(l))}%`;

/** Applies brand.ts colours to every CSS variable at runtime. */
export function applyBrand() {
  const p = hexToHsl(brand.colors.primary);
  const a = hexToHsl(brand.colors.accent);
  const bg = hexToHsl(brand.colors.background);
  const primaryIsDark = p.l < 55;
  const vars: Record<string, string> = {
    '--background': v(bg.h, bg.s, bg.l),
    '--foreground': v(p.h, p.s * 0.75, 14),
    '--card': v(bg.h, bg.s + 6, Math.min(99, bg.l + 3)),
    '--card-foreground': v(p.h, p.s * 0.75, 14),
    '--card-border': v(bg.h, bg.s * 0.5, bg.l - 8),
    '--popover': v(bg.h, bg.s + 6, Math.min(99, bg.l + 3)),
    '--popover-foreground': v(p.h, p.s * 0.75, 14),
    '--popover-border': v(bg.h, bg.s * 0.5, bg.l - 10),
    '--border': v(bg.h, bg.s * 0.5, bg.l - 10),
    '--input': v(bg.h, bg.s * 0.4, bg.l - 16),
    '--primary': v(p.h, p.s, p.l),
    '--primary-foreground': primaryIsDark ? v(bg.h, bg.s, 97) : v(p.h, p.s, 12),
    '--ring': v(p.h, p.s, p.l),
    '--secondary': v(p.h, p.s * 0.5, 92),
    '--secondary-foreground': v(p.h, p.s, p.l),
    '--muted': v(bg.h, bg.s * 0.7, bg.l - 4),
    '--muted-foreground': v(p.h, 14, 42),
    '--accent': v(a.h, a.s, a.l),
    '--accent-foreground': v(p.h, p.s, 16),
    '--sidebar': v(p.h, p.s, p.l),
    '--sidebar-foreground': v(bg.h, bg.s * 0.7, 88),
    '--sidebar-border': v(p.h, p.s * 0.8, p.l + 7),
    '--sidebar-primary': v(a.h, a.s, a.l),
    '--sidebar-primary-foreground': v(p.h, p.s, 14),
    '--sidebar-accent': v(p.h, p.s * 0.85, p.l + 7),
    '--sidebar-accent-foreground': v(bg.h, bg.s, bg.l),
    '--sidebar-ring': v(a.h, a.s, a.l),
    '--chart-1': v(p.h, p.s, p.l),
    '--chart-2': v(a.h, a.s, a.l - 8),
    '--chart-3': v(p.h, p.s * 0.6, 52),
    '--chart-4': v((p.h + 305) % 360, 28, 40),
    '--chart-5': v((a.h + 330) % 360, 55, 52),
    '--info': v(p.h, p.s, p.l + 7),
    '--info-soft': v(p.h, p.s * 0.8, 93),
  };
  const root = document.documentElement;
  for (const [k, val] of Object.entries(vars)) root.style.setProperty(k, val);
  root.style.setProperty('--app-font-sans', "'Inter', ui-sans-serif, system-ui, sans-serif");
}

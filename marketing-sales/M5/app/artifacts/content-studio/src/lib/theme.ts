import { brand } from '@/config/brand';

type HSL = { h: number; s: number; l: number };
export function hexToHsl(hex: string): HSL {
  const m = hex.replace('#', '');
  const r = parseInt(m.slice(0, 2), 16) / 255;
  const g = parseInt(m.slice(2, 4), 16) / 255;
  const b = parseInt(m.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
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
const fmt = (h: number, s: number, l: number) => `${h} ${Math.max(0, Math.min(100, s))}% ${Math.max(0, Math.min(100, l))}%`;

/** Derives every theme token from brand.colors and applies it at runtime. */
export function applyBrandTheme(): void {
  const P = hexToHsl(brand.colors.primary);
  const A = hexToHsl(brand.colors.accent);
  const B = hexToHsl(brand.colors.background);
  const ink = fmt(P.h, 45, 14);
  const vars: Record<string, string> = {
    '--background': fmt(B.h, B.s, B.l),
    '--foreground': ink,
    '--card': fmt(B.h, B.s, Math.min(99, B.l + 2.5)),
    '--card-foreground': ink,
    '--card-border': fmt(B.h, 24, 88),
    '--popover': fmt(B.h, B.s, Math.min(99, B.l + 2.5)),
    '--popover-foreground': ink,
    '--popover-border': fmt(B.h, 24, 86),
    '--border': fmt(B.h, 22, 87),
    '--input': fmt(B.h, 20, 81),
    '--primary': fmt(P.h, P.s, P.l),
    '--primary-foreground': fmt(B.h, B.s, B.l),
    '--secondary': fmt(B.h, 30, 92),
    '--secondary-foreground': ink,
    '--muted': fmt(B.h, 28, 93),
    '--muted-foreground': fmt(P.h, 14, 42),
    '--accent': fmt(A.h, A.s, A.l),
    '--accent-foreground': ink,
    '--accent-soft': fmt(A.h, A.s, 92),
    '--primary-soft': fmt(P.h, 35, 93),
    '--ring': fmt(P.h, P.s, P.l),
    '--sidebar': fmt(P.h, P.s, Math.max(8, P.l - 5)),
    '--sidebar-foreground': fmt(B.h, 25, 84),
    '--sidebar-border': fmt(P.h, P.s, P.l + 4),
    '--sidebar-primary': fmt(A.h, A.s, A.l),
    '--sidebar-primary-foreground': ink,
    '--sidebar-accent': fmt(P.h, P.s, P.l + 5),
    '--sidebar-accent-foreground': fmt(B.h, B.s, B.l),
    '--sidebar-ring': fmt(A.h, A.s, A.l),
    '--chart-1': fmt(P.h, P.s, P.l),
    '--chart-2': fmt(A.h, A.s, A.l),
    '--chart-3': fmt(P.h, 22, 70),
    '--chart-4': fmt(8, 58, 50),
    '--chart-5': fmt(158, 38, 36),
  };
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  document.title = `${brand.appName} · ${brand.companyName}`;
}

import { brand, documentTitle } from '@/config/brand';

type HSL = { h: number; s: number; l: number };

export function hexToHsl(hex: string): HSL {
  const m = hex.replace('#', '');
  const r = parseInt(m.slice(0, 2), 16) / 255;
  const g = parseInt(m.slice(2, 4), 16) / 255;
  const b = parseInt(m.slice(4, 6), 16) / 255;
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

const str = (c: HSL) => `${c.h} ${c.s}% ${c.l}%`;
const shift = (c: HSL, dl: number, ds = 0): HSL => ({
  h: c.h,
  s: Math.max(0, Math.min(100, c.s + ds)),
  l: Math.max(0, Math.min(100, c.l + dl)),
});

export function applyBrand() {
  const p = hexToHsl(brand.colors.primary);
  const a = hexToHsl(brand.colors.accent);
  const bg = hexToHsl(brand.colors.background);
  const ink = { h: p.h, s: Math.min(p.s, 40), l: 14 };
  const vars: Record<string, string> = {
    '--primary': str(p),
    '--primary-foreground': str({ h: bg.h, s: bg.s, l: 98 }),
    '--accent': str(a),
    '--accent-foreground': str({ h: a.h, s: 40, l: 18 }),
    '--background': str(bg),
    '--foreground': str(ink),
    '--card': str({ h: bg.h, s: bg.s, l: 99 }),
    '--card-foreground': str(ink),
    '--popover': str({ h: bg.h, s: bg.s, l: 99 }),
    '--popover-foreground': str(ink),
    '--secondary': str({ h: p.h, s: 22, l: 93 }),
    '--secondary-foreground': str(p),
    '--muted': str(shift(bg, -4, -20)),
    '--muted-foreground': str({ h: p.h, s: 14, l: 42 }),
    '--border': str({ h: bg.h, s: 18, l: 87 }),
    '--card-border': str({ h: bg.h, s: 18, l: 88 }),
    '--popover-border': str({ h: bg.h, s: 18, l: 86 }),
    '--input': str({ h: bg.h, s: 16, l: 82 }),
    '--ring': str(p),
    '--sidebar': str(p),
    '--sidebar-foreground': str({ h: p.h, s: 25, l: 86 }),
    '--sidebar-border': str(shift(p, 7)),
    '--sidebar-primary': str(a),
    '--sidebar-primary-foreground': str({ h: a.h, s: 40, l: 15 }),
    '--sidebar-accent': str(shift(p, 7)),
    '--sidebar-accent-foreground': str({ h: bg.h, s: bg.s, l: 98 }),
    '--sidebar-ring': str(a),
    '--chart-1': str(p),
    '--chart-2': str(a),
    '--chart-3': str(shift(p, 30, -15)),
    '--chart-4': str(shift(a, -22, -10)),
    '--chart-5': str({ h: p.h, s: 12, l: 72 }),
  };
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  document.title = documentTitle;
}

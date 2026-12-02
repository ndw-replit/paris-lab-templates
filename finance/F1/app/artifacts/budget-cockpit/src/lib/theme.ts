import { brand } from '@/config/brand';

interface Hsl { h: number; s: number; l: number }

export function hexToHsl(hex: string): Hsl {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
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

const clamp = (n: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n));
const fmt = ({ h, s, l }: Hsl) => `${h.toFixed(1)} ${clamp(s).toFixed(1)}% ${clamp(l).toFixed(1)}%`;
const tone = (c: Hsl, patch: Partial<Hsl>): Hsl => ({ ...c, ...patch });

/** Derives the full palette from brand.ts and writes it onto :root. */
export function applyBrandTheme() {
  const p = hexToHsl(brand.colors.primary);
  const a = hexToHsl(brand.colors.accent);
  const b = hexToHsl(brand.colors.background);
  const vars: Record<string, string> = {
    '--background': fmt(b),
    '--foreground': fmt(tone(p, { s: p.s * 0.7, l: 15 })),
    '--card': fmt(tone(b, { l: clamp(b.l + 2, 0, 99.4) })),
    '--card-foreground': fmt(tone(p, { s: p.s * 0.7, l: 15 })),
    '--card-border': fmt(tone(b, { s: b.s * 0.45, l: 88 })),
    '--popover': fmt(tone(b, { l: clamp(b.l + 2, 0, 99.4) })),
    '--popover-foreground': fmt(tone(p, { s: p.s * 0.7, l: 15 })),
    '--popover-border': fmt(tone(b, { s: b.s * 0.45, l: 86 })),
    '--primary': fmt(p),
    '--primary-foreground': fmt(tone(b, { l: 98 })),
    '--secondary': fmt(tone(p, { s: 22, l: 93 })),
    '--secondary-foreground': fmt(p),
    '--muted': fmt(tone(b, { s: b.s * 0.55, l: b.l - 4 })),
    '--muted-foreground': fmt(tone(p, { s: 14, l: 42 })),
    '--accent': fmt(a),
    '--accent-foreground': fmt(tone(p, { l: clamp(p.l - 6, 8) })),
    '--border': fmt(tone(b, { s: b.s * 0.45, l: 87 })),
    '--input': fmt(tone(b, { s: b.s * 0.4, l: 82 })),
    '--ring': fmt(p),
    '--sidebar': fmt(p),
    '--sidebar-foreground': fmt(tone(p, { s: 22, l: 84 })),
    '--sidebar-border': fmt(tone(p, { l: p.l + 7 })),
    '--sidebar-primary': fmt(a),
    '--sidebar-primary-foreground': fmt(tone(p, { l: clamp(p.l - 6, 8) })),
    '--sidebar-accent': fmt(tone(p, { l: p.l + 7 })),
    '--sidebar-accent-foreground': fmt(tone(b, { l: 98 })),
    '--sidebar-ring': fmt(a),
    '--chart-1': fmt(p),
    '--chart-2': fmt(a),
    '--chart-3': fmt(tone(p, { s: p.s * 0.55, l: 62 })),
    '--chart-4': fmt(tone(a, { h: (a.h + 340) % 360, s: 55, l: 48 })),
    '--chart-5': fmt(tone(p, { h: (p.h + 300) % 360, s: 30, l: 55 })),
  };
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', brand.colors.primary);
}

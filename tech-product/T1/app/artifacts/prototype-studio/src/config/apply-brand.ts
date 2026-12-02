import { brand } from './brand';

type Hsl = { h: number; s: number; l: number };

export function hexToHsl(hex: string): Hsl {
  const m = hex.replace('#', '');
  const n = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  const r = parseInt(n.slice(0, 2), 16) / 255;
  const g = parseInt(n.slice(2, 4), 16) / 255;
  const b = parseInt(n.slice(4, 6), 16) / 255;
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

const clamp = (v: number) => Math.max(0, Math.min(100, v));
const css = ({ h, s, l }: Hsl) => `${h} ${clamp(s)}% ${clamp(l)}%`;

/** Applies brand colours to the theme CSS variables. Called once at startup. */
export function applyBrand(): void {
  const root = document.documentElement;
  const p = hexToHsl(brand.colors.primary);
  const a = hexToHsl(brand.colors.accent);
  const bg = hexToHsl(brand.colors.background);
  const vars: Record<string, string> = {
    '--primary': css(p),
    '--ring': css(p),
    '--primary-foreground': css({ h: bg.h, s: bg.s, l: 97 }),
    '--accent': css(a),
    '--accent-foreground': css({ h: p.h, s: p.s, l: Math.max(10, p.l - 7) }),
    '--background': css(bg),
    '--card': css({ h: bg.h, s: bg.s, l: Math.min(99, bg.l + 3) }),
    '--popover': css({ h: bg.h, s: bg.s, l: Math.min(99, bg.l + 3) }),
    '--muted': css({ h: bg.h, s: Math.round(bg.s * 0.6), l: bg.l - 4 }),
    '--secondary': css({ h: bg.h, s: Math.round(bg.s * 0.64), l: bg.l - 5 }),
    '--border': css({ h: bg.h, s: Math.round(bg.s * 0.45), l: bg.l - 9 }),
    '--card-border': css({ h: bg.h, s: Math.round(bg.s * 0.45), l: bg.l - 9 }),
    '--input': css({ h: bg.h, s: Math.round(bg.s * 0.4), l: bg.l - 14 }),
    '--foreground': css({ h: p.h, s: Math.round(p.s * 0.75), l: 16 }),
    '--card-foreground': css({ h: p.h, s: Math.round(p.s * 0.75), l: 16 }),
    '--popover-foreground': css({ h: p.h, s: Math.round(p.s * 0.75), l: 16 }),
    '--muted-foreground': css({ h: p.h, s: 13, l: 42 }),
    '--sidebar': css({ h: p.h, s: p.s + 2, l: Math.max(8, p.l - 4) }),
    '--sidebar-foreground': css({ h: p.h, s: 25, l: 86 }),
    '--sidebar-border': css({ h: p.h, s: p.s - 10, l: p.l + 3 }),
    '--sidebar-accent': css({ h: p.h, s: p.s - 8, l: p.l + 4 }),
    '--sidebar-accent-foreground': css({ h: bg.h, s: bg.s, l: 97 }),
    '--sidebar-primary': css(a),
    '--sidebar-primary-foreground': css({ h: p.h, s: p.s, l: 15 }),
    '--sidebar-ring': css(a),
    '--chart-1': css(p),
    '--chart-2': css({ h: a.h, s: a.s, l: a.l - 8 }),
    '--chart-3': css({ h: (p.h + 350) % 360, s: 35, l: 52 }),
    '--chart-4': css({ h: (p.h + 315) % 360, s: 28, l: 42 }),
    '--chart-5': css({ h: (a.h + 331) % 360, s: 55, l: 55 }),
  };
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  root.style.setProperty('--app-font-sans', `'${brand.fontFamily}', ui-sans-serif, system-ui, sans-serif`);
  document.title = brand.appName;
}

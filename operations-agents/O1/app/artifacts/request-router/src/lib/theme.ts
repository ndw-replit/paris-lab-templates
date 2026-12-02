import { brand } from '@/config/brand';

type HSL = [number, number, number];

/** Convert a #RRGGBB / #RGB hex colour to [h, s%, l%]. */
export function hexToHsl(hex: string): HSL {
  const raw = hex.replace('#', '');
  const n = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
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
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

const css = ([h, s, l]: HSL) => `${h} ${s}% ${l}%`;
const clamp = (v: number) => Math.max(0, Math.min(100, v));
const lighten = ([h, s, l]: HSL, dl: number): HSL => [h, s, clamp(l + dl)];

/** Apply brand.colors as CSS variables on <html>. A rebrand is a one-file change in brand.ts. */
export function applyBrandTheme(): void {
  if (typeof document === 'undefined') return;
  const p = hexToHsl(brand.colors.primary);
  const a = hexToHsl(brand.colors.accent);
  const bg = hexToHsl(brand.colors.background);
  const ink: HSL = [p[0], Math.min(p[1], 45), 15];
  const card: HSL = [bg[0], bg[1], clamp(Math.max(bg[2] + 3, 98))];
  const neutral = (dl: number, ds = 22): HSL => [bg[0], Math.max(bg[1] - ds, 10), clamp(bg[2] + dl)];
  const vars: Record<string, string> = {
    '--background': css(bg),
    '--foreground': css(ink),
    '--card': css(card),
    '--card-foreground': css(ink),
    '--card-border': css(neutral(-9, 28)),
    '--popover': css(card),
    '--popover-foreground': css(ink),
    '--popover-border': css(neutral(-11, 28)),
    '--border': css(neutral(-10, 28)),
    '--input': css(neutral(-16, 32)),
    '--primary': css(p),
    '--primary-foreground': css([bg[0], bg[1], 98]),
    '--secondary': css(neutral(-5, 20)),
    '--secondary-foreground': css(p),
    '--muted': css(neutral(-4)),
    '--muted-foreground': css([p[0], 14, 42]),
    '--accent': css(a),
    '--accent-foreground': css(lighten(p, -6)),
    '--ring': css(p),
    '--sidebar': css(p),
    '--sidebar-foreground': css([p[0], 25, 82]),
    '--sidebar-border': css(lighten(p, 6)),
    '--sidebar-primary': css(a),
    '--sidebar-primary-foreground': css(lighten(p, -8)),
    '--sidebar-accent': css(lighten(p, 7)),
    '--sidebar-accent-foreground': css([bg[0], bg[1], 97]),
    '--sidebar-ring': css(a),
    '--chart-1': css(p),
    '--chart-2': css(a),
    '--chart-3': css([(a[0] + 330) % 360, 62, 49]),
    '--chart-4': css([p[0], Math.max(p[1] - 15, 10), 55]),
    '--chart-5': css(lighten(a, -22)),
    '--gold-ink': css([a[0], 62, 28]),
    '--app-font-sans': `'${brand.fontFamily}', ui-sans-serif, system-ui, sans-serif`,
  };
  const root = document.documentElement.style;
  for (const [k, v] of Object.entries(vars)) root.setProperty(k, v);
}

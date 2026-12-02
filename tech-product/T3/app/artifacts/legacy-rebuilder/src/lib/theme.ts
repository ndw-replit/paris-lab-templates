import { brand } from '@/config/brand';

export function hexToHsl(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let hue = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    hue = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hue *= 60;
  }
  return [Math.round(hue), Math.round(s * 100), Math.round(l * 100)];
}
const v = ([h, s, l]: [number, number, number]) => `${h} ${s}% ${l}%`;

/** Sets theme CSS variables on the document root from brand config hex values. */
export function applyBrandTheme() {
  const root = document.documentElement.style;
  const p = hexToHsl(brand.colors.primary);
  const a = hexToHsl(brand.colors.accent);
  const bg = hexToHsl(brand.colors.background);
  root.setProperty('--primary', v(p));
  root.setProperty('--ring', v(p));
  root.setProperty('--sidebar', v([p[0], p[1], Math.max(p[2] - 4, 8)]));
  root.setProperty('--sidebar-accent', v([p[0], p[1], p[2] + 7]));
  root.setProperty('--sidebar-primary', v(a));
  root.setProperty('--sidebar-ring', v(a));
  root.setProperty('--accent', v(a));
  root.setProperty('--accent-soft', v([a[0], a[1], 92]));
  root.setProperty('--background', v(bg));
  root.setProperty('--chart-1', v(p));
  root.setProperty('--chart-2', v(a));
  root.setProperty('--foreground', v([p[0], 35, 14]));
  document.title = brand.appName;
}

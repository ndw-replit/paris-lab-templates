import { brand } from '@/config/brand';

type HSL = [number, number, number];

export function hexToHsl(hex: string): HSL {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let hue = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) hue = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) hue = (b - r) / d + 2;
    else hue = (r - g) / d + 4;
    hue *= 60;
  }
  return [hue, s * 100, l * 100];
}

const clamp = (n: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n));
const f = ([h, s, l]: HSL) => `${Math.round(h)} ${clamp(s).toFixed(1)}% ${clamp(l).toFixed(1)}%`;

/** Converts brand.colors to the CSS variables every component uses. Call once at startup. */
export function applyBrandTheme(root: HTMLElement = document.documentElement) {
  const p = hexToHsl(brand.colors.primary);
  const a = hexToHsl(brand.colors.accent);
  const b = hexToHsl(brand.colors.background);
  const ink: HSL = [p[0], p[1] * 0.8, 14];
  const card: HSL = [b[0], b[1] * 1.2, Math.min(99.4, b[2] + 3)];
  const vars: Record<string, string> = {
    '--background': f(b),
    '--foreground': f(ink),
    '--card': f(card),
    '--card-foreground': f(ink),
    '--card-border': f([b[0], b[1] * 0.5, 87]),
    '--popover': f(card),
    '--popover-foreground': f(ink),
    '--popover-border': f([b[0], b[1] * 0.5, 85]),
    '--border': f([b[0], b[1] * 0.5, 86]),
    '--input': f([b[0], b[1] * 0.4, 80]),
    '--primary': f(p),
    '--primary-foreground': f([b[0], b[1], 97]),
    '--secondary': f([b[0], b[1] * 0.6, 91]),
    '--secondary-foreground': f(p),
    '--muted': f([b[0], b[1] * 0.6, 92]),
    '--muted-foreground': f([p[0], p[1] * 0.3, 42]),
    '--accent': f(a),
    '--accent-foreground': f([p[0], p[1], 16]),
    '--ring': f(p),
    '--chart-1': f(p),
    '--chart-2': f([a[0], a[1], a[2] - 10]),
    '--chart-3': f([190, 38, 40]),
    '--chart-4': f([12, 60, 55]),
    '--chart-5': f([p[0], p[1] * 0.5, 62]),
    '--sidebar': f([p[0], p[1], p[2] - 3]),
    '--sidebar-foreground': f([b[0], b[1] * 0.8, 90]),
    '--sidebar-border': f([p[0], p[1] * 0.8, p[2] + 4]),
    '--sidebar-primary': f([0, 0, 100]),
    '--sidebar-primary-foreground': f([p[0], p[1], 16]),
    '--sidebar-accent': f([p[0], p[1] * 0.85, p[2] + 5]),
    '--sidebar-accent-foreground': f([b[0], b[1], 97]),
    '--sidebar-ring': f(a),
    '--accent-soft': f([a[0], a[1], 90]),
    '--primary-soft': f([p[0], p[1] * 0.8, 93]),
  };
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  root.style.setProperty('--app-font-sans', `'${brand.fontFamily}', ui-sans-serif, system-ui, sans-serif`);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', brand.colors.primary);
  const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (favicon) favicon.href = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><rect width="180" height="180" fill="${brand.colors.primary}"/><text x="90" y="112" font-family="Arial,sans-serif" font-weight="700" font-size="70" fill="white" text-anchor="middle">${brand.logoInitials}</text></svg>`)}`;
}

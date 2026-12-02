export const brand = {
  companyName: 'Kestrel Facilities',
  shortName: 'Kestrel',
  productName: 'QA Scorer',
  logoInitials: 'KF',
  emailDomain: 'kestrel-facilities.fr',
  colors: {
    primary: '#1D3557',
    accent: '#E9C46A',
    background: '#FAF7F2',
  },
  defaultLanguage: 'en' as 'en' | 'fr',
  fontFamily: 'Inter',
};

export function emailFor(fullName: string): string {
  const norm = fullName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .split(/\s+/);
  return `${norm[0]}.${norm.slice(1).join('-')}@${brand.emailDomain}`;
}

function hexToHsl(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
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
  return [Math.round(hue), Math.round(s * 100), Math.round(l * 100)];
}

const fmt = ([h, s, l]: [number, number, number]) => `${h} ${s}% ${l}%`;
const clamp = (n: number) => Math.max(0, Math.min(100, n));

/** Writes brand colours onto the CSS variables so a rebrand is a one-file change. */
export function applyBrand() {
  const root = document.documentElement;
  const p = hexToHsl(brand.colors.primary);
  const a = hexToHsl(brand.colors.accent);
  const bg = hexToHsl(brand.colors.background);
  const set = (k: string, v: string) => root.style.setProperty(k, v);
  set('--primary', fmt(p));
  set('--ring', fmt(p));
  set('--chart-1', fmt(p));
  set('--accent', fmt(a));
  set('--chart-2', fmt([a[0], a[1], clamp(a[2] - 10)]));
  set('--accent-foreground', fmt([p[0], p[1], clamp(p[2] - 8)]));
  set('--background', fmt(bg));
  set('--card', fmt([bg[0], bg[1], clamp(bg[2] + 3)]));
  set('--popover', fmt([bg[0], bg[1], clamp(bg[2] + 3)]));
  set('--secondary', fmt([bg[0], Math.round(bg[1] * 0.6), clamp(bg[2] - 5)]));
  set('--muted', fmt([bg[0], Math.round(bg[1] * 0.55), clamp(bg[2] - 4)]));
  set('--sidebar', fmt([p[0], p[1], clamp(p[2] - 4)]));
  set('--sidebar-accent', fmt([p[0], clamp(p[1] - 8), clamp(p[2] + 3)]));
  set('--sidebar-border', fmt([p[0], clamp(p[1] - 10), clamp(p[2] + 3)]));
  set('--sidebar-primary', fmt(a));
  set('--sidebar-ring', fmt(a));
  set('--sidebar-primary-foreground', fmt([p[0], p[1], clamp(p[2] - 8)]));
  set('--sidebar-foreground', fmt([bg[0], clamp(bg[1] - 10), clamp(bg[2] - 4)]));
  set('--app-font-sans', `'${brand.fontFamily}', ui-sans-serif, system-ui, sans-serif`);
  document.title = `${brand.productName} · ${brand.companyName}`;
}

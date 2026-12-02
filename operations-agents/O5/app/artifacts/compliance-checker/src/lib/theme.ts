import { brand } from '@/config/brand';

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

const v = (h: number, s: number, l: number) =>
  h + ' ' + Math.max(0, Math.min(100, Math.round(s))) + '% ' + Math.max(0, Math.min(100, Math.round(l))) + '%';

export function applyBrandTheme() {
  const [ph, ps, pl] = hexToHsl(brand.colors.primary);
  const [ah, as, al] = hexToHsl(brand.colors.accent);
  const [bh, bs, bl] = hexToHsl(brand.colors.background);
  const vars: Record<string, string> = {
    '--primary': v(ph, ps, pl),
    '--primary-foreground': v(bh, bs, 98),
    '--ring': v(ph, ps, pl),
    '--background': v(bh, bs, bl),
    '--foreground': v(ph, ps * 0.6, 14),
    '--card': v(bh, bs, Math.min(99.4, bl + 2)),
    '--card-foreground': v(ph, ps * 0.6, 14),
    '--card-border': v(bh, bs * 0.45, bl - 9),
    '--popover': v(bh, bs, Math.min(99.4, bl + 2)),
    '--popover-foreground': v(ph, ps * 0.6, 14),
    '--popover-border': v(bh, bs * 0.45, bl - 9),
    '--border': v(bh, bs * 0.45, bl - 9),
    '--input': v(bh, bs * 0.4, bl - 13),
    '--muted': v(bh, bs * 0.6, bl - 4),
    '--muted-foreground': v(ph, ps * 0.25, 42),
    '--secondary': v(ph, ps * 0.35, 93),
    '--secondary-foreground': v(ph, ps, pl),
    '--accent': v(ah, as * 0.7, 92),
    '--accent-foreground': v(ph, ps, pl),
    '--brand-accent': v(ah, as, al),
    '--brand-accent-foreground': v(ph, ps, Math.max(10, pl - 6)),
    '--sidebar': v(ph, ps, pl),
    '--sidebar-foreground': v(ph, ps * 0.35, 82),
    '--sidebar-border': v(ph, ps, pl + 7),
    '--sidebar-primary': v(ah, as, al),
    '--sidebar-primary-foreground': v(ph, ps, pl),
    '--sidebar-accent': v(ph, ps, pl + 6),
    '--sidebar-accent-foreground': v(bh, bs, 97),
    '--sidebar-ring': v(ah, as, al),
    '--chart-1': v(ph, ps, pl),
    '--chart-2': v(ah, as, al),
    '--chart-3': v(ph, ps * 0.6, 55),
    '--chart-4': v(ah, as * 0.6, 40),
    '--chart-5': v(ph, ps * 0.3, 75),
  };
  const root = document.documentElement;
  for (const [k, val] of Object.entries(vars)) root.style.setProperty(k, val);
  document.title = brand.appName + ' · ' + brand.companyName;
}

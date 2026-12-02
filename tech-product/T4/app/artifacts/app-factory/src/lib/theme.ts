import { BRAND } from '@/config/brand';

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

const clamp = (n: number) => Math.max(0, Math.min(100, n));
const hsl = (h: number, s: number, l: number) => `${h} ${clamp(s)}% ${clamp(l)}%`;

export function applyBrand(): void {
  const [ph, ps, pl] = hexToHsl(BRAND.colors.primary);
  const [ah, as, al] = hexToHsl(BRAND.colors.accent);
  const [bh, bs, bl] = hexToHsl(BRAND.colors.background);
  const vars: Record<string, string> = {
    '--primary': hsl(ph, ps, pl),
    '--primary-foreground': hsl(ph, 30, 97),
    '--ring': hsl(ph, ps, pl),
    '--accent': hsl(ah, as, al),
    '--accent-foreground': hsl(ph, ps, Math.max(pl - 5, 10)),
    '--background': hsl(bh, bs, bl),
    '--foreground': hsl(ph, 35, 14),
    '--card': hsl(bh, bs, Math.min(bl + 3, 99)),
    '--card-foreground': hsl(ph, 35, 14),
    '--popover': hsl(bh, bs, Math.min(bl + 3, 99)),
    '--popover-foreground': hsl(ph, 35, 14),
    '--muted': hsl(bh, Math.round(bs / 2), bl - 4),
    '--muted-foreground': hsl(ph, 12, 42),
    '--secondary': hsl(ph, 25, 93),
    '--secondary-foreground': hsl(ph, ps, pl),
    '--border': hsl(bh, 20, 87),
    '--card-border': hsl(bh, 20, 87),
    '--input': hsl(bh, 18, 80),
    '--sidebar': hsl(ph, ps, pl - 5),
    '--sidebar-foreground': hsl(ph, 25, 86),
    '--sidebar-border': hsl(ph, ps - 10, pl + 3),
    '--sidebar-accent': hsl(ph, ps - 10, pl + 4),
    '--sidebar-accent-foreground': hsl(ph, 20, 97),
    '--sidebar-primary': hsl(ah, as, al),
    '--sidebar-primary-foreground': hsl(ph, ps, pl - 5),
    '--sidebar-ring': hsl(ah, as, al),
    '--chart-1': hsl(ph, ps, pl),
    '--chart-2': hsl(ah, as, al),
    '--chart-3': hsl(ph, 18, 74),
    '--chart-4': hsl(ph, ps, pl + 22),
    '--chart-5': hsl(ah, as, al - 26),
  };
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  document.title = `${BRAND.appName} · ${BRAND.companyName}`;
}

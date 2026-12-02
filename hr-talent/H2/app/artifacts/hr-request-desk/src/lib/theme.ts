import { brand } from "@/config/brand";

type HSL = [number, number, number];

export function hexToHsl(hex: string): HSL {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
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
  return [h, s * 100, l * 100];
}

const clamp = (n: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n));
const f = (h: number, s: number, l: number) =>
  `${h.toFixed(1)} ${clamp(s).toFixed(1)}% ${clamp(l).toFixed(1)}%`;

/** Applies brand colours to CSS variables at startup, deriving related tokens. */
export function applyBrandTheme(): void {
  const [ph, ps, pl] = hexToHsl(brand.colors.primary);
  const [ah, as, al] = hexToHsl(brand.colors.accent);
  const [bh, bs, bl] = hexToHsl(brand.colors.background);
  const fg = f(ph, Math.min(ps, 45), 14);
  const vars: Record<string, string> = {
    background: f(bh, bs, bl),
    foreground: fg,
    card: f(bh, bs, Math.min(99, bl + 2.5)),
    "card-foreground": fg,
    "card-border": f(bh, 22, 87),
    popover: f(bh, bs, Math.min(99, bl + 2.5)),
    "popover-foreground": fg,
    "popover-border": f(bh, 22, 86),
    primary: f(ph, ps, pl),
    "primary-foreground": f(bh, bs, 97),
    secondary: f(bh, 30, 91),
    "secondary-foreground": fg,
    muted: f(bh, 25, 92),
    "muted-foreground": f(ph, 14, 40),
    accent: f(ah, as, al),
    "accent-foreground": f(ph, ps, 16),
    border: f(bh, 22, 86),
    input: f(bh, 18, 80),
    ring: f(ph, ps, pl),
    sidebar: f(ph, ps, pl),
    "sidebar-foreground": f(bh, 30, 88),
    "sidebar-border": f(ph, ps, pl + 7),
    "sidebar-primary": f(ah, as, al),
    "sidebar-primary-foreground": f(ph, ps, 14),
    "sidebar-accent": f(ph, ps, pl + 6),
    "sidebar-accent-foreground": f(bh, bs, 97),
    "sidebar-ring": f(ah, as, al),
    "chart-1": f(ph, ps, pl),
    "chart-2": f(ah, as, al),
    "chart-3": f(ph, ps * 0.7, pl + 28),
    "chart-4": f(ah, as * 0.6, al - 22),
    "chart-5": f(ph, 20, 70),
  };
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(`--${k}`, v);
}

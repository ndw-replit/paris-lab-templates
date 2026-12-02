import { brand } from "@/config/brand";

type HSL = { h: number; s: number; l: number };

export function hexToHsl(hex: string): HSL {
  const m = hex.replace("#", "");
  const n = m.length === 3 ? m.split("").map((c) => c + c).join("") : m;
  const r = parseInt(n.slice(0, 2), 16) / 255;
  const g = parseInt(n.slice(2, 4), 16) / 255;
  const b = parseInt(n.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

const fmt = (c: HSL) => `${c.h} ${c.s}% ${c.l}%`;
const clamp = (n: number) => Math.max(0, Math.min(100, n));
const shift = (c: HSL, dl: number, ds = 0): HSL => ({ h: c.h, s: clamp(c.s + ds), l: clamp(c.l + dl) });

/** Converts brand.ts colours into the HSL CSS variables used by index.css. */
export function applyBrandTheme() {
  const p = hexToHsl(brand.colors.primary);
  const a = hexToHsl(brand.colors.accent);
  const bg = hexToHsl(brand.colors.background);
  const ink: HSL = { h: p.h, s: Math.min(p.s, 45), l: 14 };
  const vars: Record<string, string> = {
    "--background": fmt(bg),
    "--foreground": fmt(ink),
    "--card": fmt(shift(bg, 2.5)),
    "--popover": fmt(shift(bg, 2.5)),
    "--card-foreground": fmt(ink),
    "--popover-foreground": fmt(ink),
    "--border": fmt({ h: bg.h, s: 22, l: 86 }),
    "--card-border": fmt({ h: bg.h, s: 22, l: 87 }),
    "--popover-border": fmt({ h: bg.h, s: 22, l: 85 }),
    "--input": fmt({ h: bg.h, s: 20, l: 80 }),
    "--secondary": fmt({ h: bg.h, s: 30, l: 91 }),
    "--muted": fmt({ h: bg.h, s: 28, l: 92 }),
    "--secondary-foreground": fmt(shift(ink, 4)),
    "--muted-foreground": fmt({ h: p.h, s: 14, l: 42 }),
    "--primary": fmt(p),
    "--primary-foreground": fmt(shift(bg, 1)),
    "--accent": fmt(a),
    "--accent-foreground": fmt(ink),
    "--ring": fmt(p),
    "--sidebar": fmt(shift(p, -5)),
    "--sidebar-foreground": fmt({ h: bg.h, s: 30, l: 90 }),
    "--sidebar-border": fmt(shift(p, 1, -10)),
    "--sidebar-primary": fmt(a),
    "--sidebar-primary-foreground": fmt(ink),
    "--sidebar-accent": fmt(shift(p, 2, -8)),
    "--sidebar-accent-foreground": fmt(bg),
    "--sidebar-ring": fmt(a),
    "--chart-1": fmt(p),
    "--chart-2": fmt(shift(a, -10)),
    "--chart-3": fmt({ h: (p.h + 340) % 360, s: 30, l: 50 }),
    "--chart-4": fmt({ h: 160, s: 25, l: 40 }),
    "--chart-5": fmt({ h: 20, s: 45, l: 55 }),
  };
  const root = document.documentElement;
  Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  root.style.setProperty("--app-font-sans", `'${brand.fontFamily}', ui-sans-serif, system-ui, sans-serif`);
}

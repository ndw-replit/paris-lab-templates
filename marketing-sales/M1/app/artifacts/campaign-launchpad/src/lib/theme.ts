import { brand } from "@/config/brand";

type HSL = { h: number; s: number; l: number };

export function hexToHsl(hex: string): HSL {
  const m = hex.replace("#", "");
  const full = m.length === 3 ? m.split("").map((c) => c + c).join("") : m;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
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
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

const fmt = ({ h, s, l }: HSL) => `${h} ${s}% ${l}%`;
const clamp = (n: number) => Math.max(0, Math.min(100, n));
const shade = (c: HSL, dl: number, ds = 0): HSL => ({ h: c.h, s: clamp(c.s + ds), l: clamp(c.l + dl) });

export function applyBrandTheme() {
  const p = hexToHsl(brand.colors.primary);
  const a = hexToHsl(brand.colors.accent);
  const bg = hexToHsl(brand.colors.background);
  const fg: HSL = { h: p.h, s: Math.min(p.s, 45), l: 14 };
  const onDark = fmt({ h: bg.h, s: bg.s, l: 97 });
  const vars: Record<string, string> = {
    "--primary": fmt(p),
    "--primary-foreground": onDark,
    "--accent": fmt(a),
    "--accent-foreground": fmt({ h: p.h, s: p.s, l: Math.min(p.l, 16) }),
    "--background": fmt(bg),
    "--foreground": fmt(fg),
    "--card": fmt({ h: bg.h, s: bg.s, l: Math.min(99, bg.l + 2) }),
    "--card-foreground": fmt(fg),
    "--card-border": fmt({ h: bg.h, s: Math.round(bg.s * 0.4), l: 88 }),
    "--popover": fmt({ h: bg.h, s: bg.s, l: Math.min(99, bg.l + 2) }),
    "--popover-foreground": fmt(fg),
    "--popover-border": fmt({ h: bg.h, s: Math.round(bg.s * 0.4), l: 86 }),
    "--border": fmt({ h: bg.h, s: Math.round(bg.s * 0.4), l: 86 }),
    "--input": fmt({ h: bg.h, s: Math.round(bg.s * 0.35), l: 80 }),
    "--secondary": fmt({ h: bg.h, s: Math.round(bg.s * 0.55), l: 92 }),
    "--secondary-foreground": fmt(fg),
    "--muted": fmt({ h: bg.h, s: Math.round(bg.s * 0.5), l: 93 }),
    "--muted-foreground": fmt({ h: p.h, s: 14, l: 42 }),
    "--ring": fmt(p),
    "--sidebar": fmt(shade(p, -6)),
    "--sidebar-foreground": fmt({ h: bg.h, s: 30, l: 90 }),
    "--sidebar-border": fmt(shade(p, 1, -10)),
    "--sidebar-primary": fmt(a),
    "--sidebar-primary-foreground": fmt({ h: p.h, s: p.s, l: 14 }),
    "--sidebar-accent": fmt(shade(p, 0, -10)),
    "--sidebar-accent-foreground": onDark,
    "--sidebar-ring": fmt(a),
    "--chart-1": fmt(p),
    "--chart-2": fmt(shade(a, -10)),
    "--chart-3": fmt({ h: p.h - 10, s: 35, l: 52 }),
    "--chart-4": fmt({ h: (p.h + 170) % 360, s: 30, l: 40 }),
    "--chart-5": fmt({ h: p.h, s: 15, l: 65 }),
  };
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  document.title = `${brand.appName} | ${brand.companyName}`;
}

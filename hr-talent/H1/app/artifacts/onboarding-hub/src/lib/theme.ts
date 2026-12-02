import { brand } from "@/config/brand";

interface Hsl { h: number; s: number; l: number }

export function hexToHsl(hex: string): Hsl {
  const m = hex.replace("#", "");
  const n = m.length === 3 ? m.split("").map((c) => c + c).join("") : m;
  const r = parseInt(n.slice(0, 2), 16) / 255;
  const g = parseInt(n.slice(2, 4), 16) / 255;
  const b = parseInt(n.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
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

const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
const v = (c: Hsl, d: Partial<Hsl> = {}) =>
  `${d.h ?? c.h} ${clamp(d.s ?? c.s)}% ${clamp(d.l ?? c.l)}%`;

/** Derives the full palette from the three brand colours and writes CSS variables. */
export function applyTheme() {
  const p = hexToHsl(brand.colors.primary);
  const a = hexToHsl(brand.colors.accent);
  const bg = hexToHsl(brand.colors.background);
  const vars: Record<string, string> = {
    "--background": v(bg),
    "--foreground": v(p, { s: p.s * 0.6, l: 14 }),
    "--card": v(bg, { l: Math.min(99.5, bg.l + 2.5) }),
    "--card-foreground": v(p, { s: p.s * 0.6, l: 14 }),
    "--card-border": v(bg, { s: bg.s * 0.5, l: bg.l - 9 }),
    "--popover": v(bg, { l: Math.min(99.5, bg.l + 2.5) }),
    "--popover-foreground": v(p, { s: p.s * 0.6, l: 14 }),
    "--popover-border": v(bg, { s: bg.s * 0.5, l: bg.l - 10 }),
    "--border": v(bg, { s: bg.s * 0.5, l: bg.l - 9 }),
    "--input": v(bg, { s: bg.s * 0.4, l: bg.l - 15 }),
    "--primary": v(p),
    "--primary-foreground": v(bg, { l: 98 }),
    "--secondary": v(p, { s: p.s * 0.35, l: 93 }),
    "--secondary-foreground": v(p, { l: p.l - 4 }),
    "--muted": v(bg, { s: bg.s * 0.6, l: bg.l - 4 }),
    "--muted-foreground": v(p, { s: p.s * 0.25, l: 42 }),
    "--accent": v(a),
    "--accent-foreground": v(p, { l: 16 }),
    "--accent-soft": v(a, { l: 92 }),
    "--accent-strong": v(a, { s: a.s * 0.8, l: 34 }),
    "--primary-soft": v(p, { s: p.s * 0.4, l: 94 }),
    "--ring": v(p, { l: p.l + 12 }),
    "--sidebar": v(p),
    "--sidebar-foreground": v(bg, { s: 25, l: 84 }),
    "--sidebar-border": v(p, { l: p.l + 7 }),
    "--sidebar-primary": v(a),
    "--sidebar-primary-foreground": v(p, { l: 14 }),
    "--sidebar-accent": v(p, { l: p.l + 8 }),
    "--sidebar-accent-foreground": v(bg, { l: 98 }),
    "--sidebar-ring": v(a),
    "--chart-1": v(p),
    "--chart-2": v(a),
    "--chart-3": v(p, { s: p.s * 0.6, l: 58 }),
    "--chart-4": v(a, { s: a.s * 0.7, l: 46 }),
    "--chart-5": v(p, { s: p.s * 0.3, l: 78 }),
    "--app-font-sans": `'${brand.fontFamily}', ui-sans-serif, system-ui, sans-serif`,
  };
  const root = document.documentElement;
  for (const [k, val] of Object.entries(vars)) root.style.setProperty(k, val);
  document.title = `${brand.appName} · ${brand.companyName}`;
  if (brand.fontFamily !== "Inter" && !document.getElementById("brand-font")) {
    const link = document.createElement("link");
    link.id = "brand-font";
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(brand.fontFamily)}:wght@400;500;600;700&display=swap`;
    document.head.appendChild(link);
  }
}

import { brand } from "@/config/brand";

type HSL = { h: number; s: number; l: number };

export function hexToHsl(hex: string): HSL {
  const v = hex.replace("#", "");
  const r = parseInt(v.slice(0, 2), 16) / 255;
  const g = parseInt(v.slice(2, 4), 16) / 255;
  const b = parseInt(v.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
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

const str = (c: HSL) => `${c.h} ${c.s}% ${c.l}%`;
const withL = (c: HSL, l: number, s?: number): HSL => ({ h: c.h, s: s ?? c.s, l: Math.max(0, Math.min(100, l)) });
const fg = (c: HSL) => (c.l > 60 ? str(withL(c, 13, Math.min(c.s, 35))) : "0 0% 98%");

export function applyBrandTheme() {
  const p = hexToHsl(brand.colors.primary);
  const a = hexToHsl(brand.colors.accent);
  const bg = hexToHsl(brand.colors.background);
  const vars: Record<string, string> = {
    "--primary": str(p),
    "--primary-foreground": fg(p),
    "--ring": str(p),
    "--accent": str(a),
    "--accent-foreground": fg(a),
    "--background": str(bg),
    "--foreground": str(withL(p, 13, Math.min(p.s, 35))),
    "--primary-soft": str(withL(p, 95, Math.min(p.s, 40))),
    "--accent-soft": str(withL(a, 92)),
    "--sidebar": str(p),
    "--sidebar-foreground": str(withL(p, 90, 25)),
    "--sidebar-border": str(withL(p, p.l + 8)),
    "--sidebar-accent": str(withL(p, p.l + 7)),
    "--sidebar-accent-foreground": "0 0% 98%",
    "--sidebar-primary": "0 0% 100%",
    "--sidebar-primary-foreground": str(p),
    "--sidebar-ring": str(a),
    "--chart-1": str(p),
    "--chart-2": str(a),
    "--chart-3": str(withL(p, 62, Math.max(20, p.s - 20))),
    "--chart-4": str(withL(a, Math.max(30, a.l - 25))),
    "--chart-5": str(withL(p, 80, Math.max(15, p.s - 25))),
  };
  const root = document.documentElement;
  root.style.setProperty("--app-font-sans", `"${brand.font}", sans-serif`);
  Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (icon) icon.href = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><path fill="${brand.colors.primary}" d="M0 0h80v80H0z"/><text x="40" y="48" text-anchor="middle" fill="white" font-family="sans-serif" font-size="28" font-weight="700">${brand.logoInitials}</text></svg>`)}`;
  document.title = `${brand.appName} · ${brand.companyName}`;
}

import { brand } from "@/config/brand";

export function hexToHsl(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let hue = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) hue = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) hue = (b - r) / d + 2;
    else hue = (r - g) / d + 4;
    hue *= 60;
  }
  return [Math.round(hue * 10) / 10, Math.round(s * 1000) / 10, Math.round(l * 1000) / 10];
}

const f = (h: number, s: number, l: number) =>
  `${h} ${Math.max(0, Math.min(100, s))}% ${Math.max(0, Math.min(100, l))}%`;

/** Writes CSS variables derived from brand.ts so the hex values restyle the app at runtime. */
export function applyBrand() {
  const root = document.documentElement.style;
  const [ph, ps, pl] = hexToHsl(brand.colors.primary);
  const [ah, as, al] = hexToHsl(brand.colors.accent);
  const [bh, bs, bl] = hexToHsl(brand.colors.background);
  const vars: Record<string, string> = {
    "--background": f(bh, bs, bl),
    "--foreground": f(ph, ps * 0.6, 14),
    "--card": f(bh, bs, Math.min(99.4, bl + 2.6)),
    "--card-foreground": f(ph, ps * 0.6, 14),
    "--card-border": f(bh, bs * 0.5, bl - 9),
    "--popover": f(bh, bs, Math.min(99.4, bl + 2.6)),
    "--popover-foreground": f(ph, ps * 0.6, 14),
    "--popover-border": f(bh, bs * 0.5, bl - 10),
    "--border": f(bh, bs * 0.5, bl - 9),
    "--input": f(bh, bs * 0.4, bl - 15),
    "--primary": f(ph, ps, pl),
    "--primary-foreground": f(bh, bs, 98),
    "--secondary": f(ph, ps * 0.35, 92),
    "--secondary-foreground": f(ph, ps, pl),
    "--muted": f(bh, bs * 0.6, bl - 4),
    "--muted-foreground": f(ph, ps * 0.25, 40),
    "--accent": f(ah, as, al),
    "--accent-foreground": f(ph, ps, Math.max(10, pl - 8)),
    "--ring": f(ph, ps, pl + 10),
    "--sidebar": f(ph, ps, Math.max(8, pl - 4)),
    "--sidebar-foreground": f(bh, bs * 0.5, 88),
    "--sidebar-border": f(ph, ps, pl + 4),
    "--sidebar-primary": f(ah, as, al),
    "--sidebar-primary-foreground": f(ph, ps, 12),
    "--sidebar-accent": f(ph, ps * 0.8, pl + 6),
    "--sidebar-accent-foreground": f(bh, bs, 98),
    "--sidebar-ring": f(ah, as, al),
    "--chart-1": f(ph, ps, pl),
    "--chart-2": f(ah, as, al),
    "--chart-3": f(ph, ps * 0.6, pl + 25),
    "--chart-4": f(ah, as * 0.6, al - 20),
    "--chart-5": f(ph, ps * 0.3, 60),
    "--app-font-sans": `'${brand.fontFamily}', ui-sans-serif, system-ui, sans-serif`,
    "--fix-primary": brand.designFile.primary,
    "--fix-accent": brand.designFile.accent,
  };
  for (const [k, v] of Object.entries(vars)) root.setProperty(k, v);
  const id = "brand-font";
  if (!document.getElementById(id)) {
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(brand.fontFamily)}:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap`;
    document.head.appendChild(link);
  }
  document.title = `${brand.productName} · ${brand.companyName}`;
}

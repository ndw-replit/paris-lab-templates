import { brand } from "@/config/brand";

function hexToHsl(hex: string): [number, number, number] {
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
  return [Math.round(hue), Math.round(s * 100), Math.round(l * 100)];
}
const v = (h: number, s: number, l: number) => `${h} ${s}% ${Math.max(0, Math.min(100, l))}%`;

export function applyBrandTheme() {
  const [ph, ps, pl] = hexToHsl(brand.colors.primary);
  const [ah, as, al] = hexToHsl(brand.colors.accent);
  const [bh, bs, bl] = hexToHsl(brand.colors.background);
  const root = document.documentElement.style;
  const set = (k: string, val: string) => root.setProperty(k, val);
  set("--background", v(bh, bs, bl));
  set("--foreground", v(ph, ps, 14));
  set("--card", v(bh, bs, Math.min(99, bl + 2)));
  set("--card-foreground", v(ph, ps, 14));
  set("--card-border", v(bh, 22, 87));
  set("--popover", v(bh, bs, Math.min(99, bl + 2)));
  set("--popover-foreground", v(ph, ps, 14));
  set("--popover-border", v(bh, 22, 85));
  set("--border", v(bh, 22, 87));
  set("--input", v(bh, 18, 80));
  set("--primary", v(ph, ps, pl));
  set("--primary-foreground", v(bh, bs, 97));
  set("--secondary", v(bh, 26, 92));
  set("--secondary-foreground", v(ph, ps, 20));
  set("--muted", v(bh, 24, 93));
  set("--muted-foreground", v(ph, 14, 42));
  set("--accent", v(ah, as, al));
  set("--accent-foreground", v(ph, ps, 16));
  set("--ring", v(ph, ps, pl + 12));
  set("--destructive", "4 62% 46%");
  set("--destructive-foreground", v(bh, bs, 97));
  set("--sidebar", v(ph, ps, Math.max(8, pl - 6)));
  set("--sidebar-foreground", v(bh, 30, 88));
  set("--sidebar-border", v(ph, ps, pl + 2));
  set("--sidebar-primary", v(ah, as, al));
  set("--sidebar-primary-foreground", v(ph, ps, 14));
  set("--sidebar-accent", v(ph, ps - 10, pl + 6));
  set("--sidebar-accent-foreground", v(bh, bs, 97));
  set("--sidebar-ring", v(ah, as, al));
  set("--chart-1", v(ph, ps, pl));
  set("--chart-2", v(ah, as, al - 8));
  set("--chart-3", v(ph, ps - 20, pl + 25));
  set("--chart-4", "12 58% 52%");
  set("--chart-5", v(ah, as - 20, al + 10));
  set("--brand-accent-soft", v(ah, as, 92));
  set("--app-font-sans", `'${brand.fontFamily}', system-ui, sans-serif`);
  const fontId = "brand-font";
  if (!document.getElementById(fontId)) {
    const link = document.createElement("link");
    link.id = fontId;
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(brand.fontFamily)}:wght@400;500;600;700&display=swap`;
    document.head.appendChild(link);
  }
  document.title = `${brand.productName} · ${brand.companyName}`;
  document.documentElement.lang = localStorage.getItem("triage-desk:lang") ?? brand.defaultLanguage;
}

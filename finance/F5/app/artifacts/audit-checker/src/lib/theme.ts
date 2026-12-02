import { brand } from "@/config/brand";

type HSL = [number, number, number];

function hexToHsl(hex: string): HSL {
  const h = hex.replace("#", "");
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

const css = ([h, s, l]: HSL) => `${h} ${s}% ${l}%`;
const clamp = (n: number) => Math.max(0, Math.min(100, n));
const shift = ([h, s, l]: HSL, dl: number, ds = 0): HSL => [h, clamp(s + ds), clamp(l + dl)];

/** Derives every theme CSS variable from brand.colors so a rebrand is a one-file change. */
export function applyBrandTheme(): void {
  const p = hexToHsl(brand.colors.primary);
  const a = hexToHsl(brand.colors.accent);
  const bg = hexToHsl(brand.colors.background);
  const ink: HSL = [p[0], Math.min(p[1], 45), 14];
  const card: HSL = [bg[0], bg[1], clamp(bg[2] + 2)];
  const vars: Record<string, string> = {
    "--background": css(bg),
    "--foreground": css(ink),
    "--card": css(card),
    "--card-foreground": css(ink),
    "--card-border": css(shift(bg, -10, -20)),
    "--popover": css(card),
    "--popover-foreground": css(ink),
    "--popover-border": css(shift(bg, -11, -20)),
    "--border": css(shift(bg, -10, -20)),
    "--input": css(shift(bg, -17, -25)),
    "--primary": css(p),
    "--primary-foreground": css(card),
    "--ring": css(shift(p, 10)),
    "--secondary": css(shift(bg, -5, -15)),
    "--secondary-foreground": css(ink),
    "--muted": css(shift(bg, -4, -15)),
    "--muted-foreground": css([p[0], 14, 42]),
    "--accent": css(a),
    "--accent-foreground": css(shift(p, -8)),
    "--sidebar": css(p),
    "--sidebar-foreground": css(shift(bg, -3)),
    "--sidebar-border": css(shift(p, 7)),
    "--sidebar-primary": css(a),
    "--sidebar-primary-foreground": css(shift(p, -8)),
    "--sidebar-accent": css(shift(p, 7)),
    "--sidebar-accent-foreground": css(card),
    "--sidebar-ring": css(a),
    "--chart-1": css(p),
    "--chart-2": css(a),
  };
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  root.style.setProperty("--app-font-sans", `'${brand.fontFamily}', ui-sans-serif, system-ui, sans-serif`);
}

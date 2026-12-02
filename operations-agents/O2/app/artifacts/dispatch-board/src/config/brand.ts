export const brand = {
  companyName: "Kestrel Facilities",
  shortName: "Kestrel",
  logoInitials: "KF",
  emailDomain: "kestrel-facilities.fr",
  appName: "Dispatch Board",
  defaultLanguage: "en" as "en" | "fr",
  colors: {
    primary: "#1D3557",
    accent: "#E9C46A",
    background: "#FAF7F2",
  },
};

export function hexToHsl(hex: string): [number, number, number] {
  const m = hex.replace("#", "");
  const r = parseInt(m.slice(0, 2), 16) / 255;
  const g = parseInt(m.slice(2, 4), 16) / 255;
  const b = parseInt(m.slice(4, 6), 16) / 255;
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
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

const trip = (h: number, s: number, l: number) => `${h} ${s}% ${Math.max(0, Math.min(100, l))}%`;

export function emailFor(fullName: string) {
  const [first, ...rest] = fullName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(" ");
  return `${first}.${rest.join("-")}@${brand.emailDomain}`;
}

export function applyBrand() {
  const root = document.documentElement;
  const [ph, ps, pl] = hexToHsl(brand.colors.primary);
  const [ah, as, al] = hexToHsl(brand.colors.accent);
  const [bh, bs, bl] = hexToHsl(brand.colors.background);
  const vars: Record<string, string> = {
    "--primary": trip(ph, ps, pl),
    "--ring": trip(ph, ps, pl),
    "--accent": trip(ah, as, al),
    "--accent-foreground": trip(ph, ps, Math.max(8, pl - 9)),
    "--background": trip(bh, bs, bl),
    "--card": trip(bh, bs, Math.min(99, bl + 3)),
    "--popover": trip(bh, bs, Math.min(99, bl + 3)),
    "--secondary": trip(bh, Math.max(10, bs - 20), bl - 5),
    "--muted": trip(bh, Math.max(10, bs - 22), bl - 4),
    "--border": trip(bh, Math.max(10, bs - 28), bl - 10),
    "--card-border": trip(bh, Math.max(10, bs - 28), bl - 9),
    "--input": trip(bh, Math.max(10, bs - 30), bl - 16),
    "--foreground": trip(ph, ps, Math.max(8, pl - 9)),
    "--sidebar": trip(ph, ps, Math.max(8, pl - 5)),
    "--sidebar-border": trip(ph, Math.max(10, ps - 10), pl + 1),
    "--sidebar-accent": trip(ph, Math.max(10, ps - 10), pl + 1),
    "--sidebar-primary": trip(ah, as, al),
    "--sidebar-primary-foreground": trip(ph, ps, Math.max(8, pl - 9)),
    "--sidebar-ring": trip(ah, as, al),
    "--chart-1": trip(ph, ps, pl),
    "--chart-2": trip(ah, as, al - 10),
  };
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  document.title = `${brand.appName} · ${brand.companyName}`;
}

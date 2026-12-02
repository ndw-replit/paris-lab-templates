/**
 * Single brand configuration. Change values here to rebrand the whole app:
 * company name, mark, e-mail domain and the three theme colours.
 */
export const brand = {
  companyName: 'Kestrel Facilities',
  shortName: 'Kestrel',
  logoInitials: 'KF',
  emailDomain: 'kestrel.example',
  colors: {
    primary: '#1D3557',
    accent: '#E9C46A',
    background: '#FAF7F2',
  },
  defaultLanguage: 'en' as 'en' | 'fr',
  /** The application's "today" (Friday 27 November 2026). */
  appToday: '2026-11-27',
};

export function brandEmail(local: string): string {
  return `${local}@${brand.emailDomain}`;
}

type Hsl = { h: number; s: number; l: number };

function hexToHsl(hex: string): Hsl {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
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

const clamp = (n: number) => Math.max(0, Math.min(100, n));
const v = (h: number, s: number, l: number) => `${h} ${clamp(s)}% ${clamp(l)}%`;

/** Writes the brand colours (and tokens derived from them) onto :root. */
export function applyBrandTheme(): void {
  const p = hexToHsl(brand.colors.primary);
  const a = hexToHsl(brand.colors.accent);
  const b = hexToHsl(brand.colors.background);
  const tokens: Record<string, string> = {
    '--primary': v(p.h, p.s, p.l),
    '--primary-foreground': v(b.h, b.s, 97),
    '--ring': v(p.h, p.s, p.l + 10),
    '--foreground': v(p.h, Math.round(p.s * 0.7), 14),
    '--card-foreground': v(p.h, Math.round(p.s * 0.7), 14),
    '--popover-foreground': v(p.h, Math.round(p.s * 0.7), 14),
    '--secondary': v(p.h, 28, 93),
    '--secondary-foreground': v(p.h, p.s, p.l),
    '--muted-foreground': v(p.h, 12, 42),
    '--accent': v(a.h, a.s, a.l),
    '--accent-foreground': v(a.h, 60, 18),
    '--accent-soft': v(a.h, a.s, 92),
    '--background': v(b.h, b.s, b.l),
    '--card': v(b.h, b.s, 99),
    '--card-border': v(b.h, 20, 87),
    '--popover': v(b.h, b.s, 99),
    '--popover-border': v(b.h, 20, 85),
    '--muted': v(b.h, 28, 92),
    '--border': v(b.h, 18, 86),
    '--input': v(b.h, 16, 80),
    '--sidebar': v(p.h, p.s, p.l),
    '--sidebar-foreground': v(p.h, 25, 88),
    '--sidebar-border': v(p.h, p.s, p.l + 7),
    '--sidebar-primary': v(a.h, a.s, a.l),
    '--sidebar-primary-foreground': v(p.h, p.s, p.l - 6),
    '--sidebar-accent': v(p.h, p.s - 6, p.l + 7),
    '--sidebar-accent-foreground': v(b.h, b.s, 97),
    '--sidebar-ring': v(a.h, a.s, a.l),
    '--chart-1': v(p.h, p.s, p.l),
    '--chart-2': v(a.h, a.s, a.l),
    '--chart-3': v(p.h, 30, 55),
    '--chart-4': v(a.h, 40, 45),
    '--chart-5': v(p.h, 20, 75),
  };
  const root = document.documentElement;
  for (const [k, val] of Object.entries(tokens)) root.style.setProperty(k, val);
}

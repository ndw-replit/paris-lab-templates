/**
 * Branding config — the single file to edit for a rebrand.
 *
 * Every screen reads company identity, colours and default language from here.
 * Colours are hex; the app converts them to CSS variables at startup
 * (see applyBrandTheme in src/lib/theme.ts).
 */
export const brand = {
  companyName: 'SLB',
  shortName: 'SLB',
  logoInitials: 'SLB',
  emailDomain: 'slb.com',
  sites: ['Saudi Arabia'],
  colors: {
    primary: '#0014DC',
    accent: '#1D4F76',
    background: '#FFFFFF',
  },
  fontFamily: 'Outfit',
  defaultLanguage: 'en' as 'en' | 'fr',
  /** localStorage key prefix; change it on rebrand so workspaces don't collide. */
  storageKey: 'slb-skills-gap-prd-v1',
} as const;

export type Brand = typeof brand;

export function emailFor(fullName: string): string {
  const local = fullName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '.');
  return `${local}@${brand.emailDomain}`;
}

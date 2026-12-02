/**
 * Branding config — the single file to edit for a rebrand.
 *
 * Every screen reads company identity, colours and default language from here.
 * Colours are hex; the app converts them to CSS variables at startup
 * (see applyBrandTheme in src/lib/theme.ts).
 */
export const brand = {
  companyName: 'Kestrel Facilities',
  shortName: 'Kestrel',
  logoInitials: 'KF',
  emailDomain: 'kestrel-facilities.fr',
  headquarters: 'Lyon',
  headcount: 1200,
  sites: ['Lyon', 'Grenoble', 'Annecy', 'Saint-Etienne'],
  colors: {
    primary: '#1D3557',
    accent: '#E9C46A',
    background: '#FAF7F2',
  },
  fontFamily: 'Inter',
  defaultLanguage: 'en' as 'en' | 'fr',
  /** localStorage key prefix; change it on rebrand so workspaces don't collide. */
  storageKey: 'kestrel-training-tracker',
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

/** Single source for suite branding and versioned browser storage. */
export const brand = {
  appName: 'Internal Talent Match',
  companyName: 'SLB',
  shortName: 'SLB',
  logoInitials: 'SLB',
  emailDomain: 'slb.com',
  font: 'Outfit',
  colors: { primary: '#0014DC', accent: '#1D4F76', background: '#FFFFFF' },
  defaultLanguage: 'en' as 'en' | 'fr',
  today: '2026-12-03',
  storageKey: 'slb-internal-talent-match.v2',
} as const;
export type Brand = typeof brand;

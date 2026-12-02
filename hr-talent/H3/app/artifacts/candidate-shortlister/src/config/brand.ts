/**
 * The ONE branding config. Change values here to rebrand the whole app:
 * colours are converted to HSL at startup and pushed into the theme variables.
 */
export const brand = {
  appName: 'Candidate Shortlister',
  companyName: 'Kestrel Facilities',
  shortName: 'Kestrel',
  logoInitials: 'KF',
  emailDomain: 'kestrel-facilities.fr',
  colors: {
    primary: '#1D3557',
    accent: '#E9C46A',
    background: '#FAF7F2',
  },
  defaultLanguage: 'en' as 'en' | 'fr',
  /** Business "today" for the workspace (YYYY-MM-DD). */
  today: '2026-11-27',
} as const;

export type Brand = typeof brand;

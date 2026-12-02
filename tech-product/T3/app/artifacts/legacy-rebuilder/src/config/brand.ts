/**
 * Brand configuration — the ONLY place for company identity and theme colours.
 * A rebrand is a one-file change.
 */
export type Lang = 'en' | 'fr';

export const brand = {
  appName: 'Legacy Rebuilder',
  companyName: 'Kestrel Facilities',
  shortName: 'Kestrel',
  logoInitials: 'KF',
  emailDomain: 'kestrel-facilities.fr',
  colors: {
    primary: '#1D3557',
    accent: '#E9C46A',
    background: '#FAF7F2',
  },
  defaultLanguage: 'en' as Lang,
  timeZone: 'Europe/Paris',
};

export const storageKey = `${brand.shortName.toLowerCase()}.legacy-rebuilder.v1`;
export const uiStorageKey = `${brand.shortName.toLowerCase()}.legacy-rebuilder.ui`;

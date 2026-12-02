export type Language = 'en' | 'fr';

export const brand = {
  companyName: 'Kestrel Facilities',
  shortName: 'Kestrel',
  appName: 'Compliance Checker',
  logoInitials: 'KF',
  emailDomain: 'kestrel-facilities.fr',
  colors: {
    primary: '#1D3557',
    accent: '#E9C46A',
    background: '#FAF7F2',
  },
  defaultLanguage: 'en' as Language,
};

const slug = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

export const storageKey = (k: string) => slug(brand.shortName) + '-compliance:' + k;

export const personEmail = (first: string, last: string) =>
  slug(first) + '.' + slug(last) + '@' + brand.emailDomain;

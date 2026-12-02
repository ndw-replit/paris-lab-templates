/**
 * Single branding config. Changing this file alone rebrands the whole app:
 * header mark, document title, internal e-mail addresses, CSV file names and
 * the colour theme (applied at startup by applyBrandTheme in src/lib/theme.ts).
 */
export const brand = {
  companyName: 'Kestrel Facilities',
  shortName: 'Kestrel',
  productName: 'Custom CRM & Pipeline',
  logoInitials: 'KF',
  emailDomain: 'kestrel-facilities.fr',
  colors: {
    primary: '#1D3557',
    accent: '#E9C46A',
    background: '#FAF7F2',
  },
  defaultLanguage: 'en' as 'en' | 'fr',
  fontFamily: 'Inter',
};

export type Brand = typeof brand;

/** Slug used for file names and storage keys, derived from the short name. */
export const brandSlug = brand.shortName
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-');

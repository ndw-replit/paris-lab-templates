/**
 * Single brand configuration. A rebrand is a one-file change:
 * every screen, colour, email address and storage key reads from here.
 */
export const brand = {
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
  productName: 'Visit Scheduler',
  headquarters: 'Lyon',
};

export const storagePrefix = `${brand.shortName.toLowerCase().replace(/[^a-z0-9]/g, '')}.visit-scheduler`;

export function emailFor(firstName: string, lastName: string): string {
  const clean = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z-]/g, '');
  return `${clean(firstName)}.${clean(lastName)}@${brand.emailDomain}`;
}

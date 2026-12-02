/**
 * Single source of truth for branding. Change values here to rebrand the studio.
 * Colours are applied at runtime as CSS variables (see src/lib/theme.ts).
 */
export const branding = {
  companyName: 'Kestrel Facilities',
  shortName: 'Kestrel',
  productName: 'Prospect POC Studio',
  logoInitials: 'KF',
  emailDomain: 'kestrel-facilities.fr',
  colors: {
    primary: '#1D3557',
    accent: '#E9C46A',
    background: '#FAF7F2',
  },
  defaultLanguage: 'en' as 'en' | 'fr',
};

export function emailFor(firstName: string, lastName: string): string {
  const clean = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z]/g, '');
  return `${clean(firstName)}.${clean(lastName)}@${branding.emailDomain}`;
}

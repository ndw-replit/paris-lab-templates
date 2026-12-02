// Single source of truth for brand identity. Change this file to rebrand the app.
export type Lang = 'en' | 'fr';

export const brand: {
  companyName: string;
  shortName: string;
  logoInitials: string;
  emailDomain: string;
  colors: { primary: string; accent: string; background: string };
  defaultLanguage: Lang;
  productName: string;
} = {
  companyName: 'Kestrel Facilities',
  shortName: 'Kestrel',
  logoInitials: 'KF',
  emailDomain: 'kestrel-facilities.fr',
  colors: {
    primary: '#1D3557',
    accent: '#E9C46A',
    background: '#FAF7F2',
  },
  defaultLanguage: 'en',
  productName: 'Document-to-Action Reader',
};

export function personEmail(name: string): string {
  const clean = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .join('.');
  return `${clean}@${brand.emailDomain}`;
}

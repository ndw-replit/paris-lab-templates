// Single branding config. A rebrand is a one-file change.
export const brand = {
  companyName: 'Kestrel Facilities',
  shortName: 'Kestrel',
  logoInitials: 'KF',
  emailDomain: 'kestrel-facilities.fr',
  productName: 'Self-Service Portal',
  defaultLanguage: 'en' as 'en' | 'fr',
  colors: {
    primary: '#1D3557',
    accent: '#E9C46A',
    background: '#FAF7F2',
  },
};

export const documentTitle = `${brand.productName} - ${brand.companyName}`;

export function emailFor(fullName: string): string {
  const [first, ...rest] = fullName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(' ');
  return `${first}.${rest.join('-')}@${brand.emailDomain}`;
}

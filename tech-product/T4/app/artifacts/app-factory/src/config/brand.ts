// Single brand configuration. A rebrand is a change to this file only.
export const BRAND = {
  appName: 'Spreadsheet-to-App Factory',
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
  storageKeyPrefix: 'kestrel-app-factory',
} as const;

export function emailFor(firstName: string, lastName: string): string {
  const norm = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z-]/g, '');
  return `${norm(firstName)}.${norm(lastName)}@${BRAND.emailDomain}`;
}

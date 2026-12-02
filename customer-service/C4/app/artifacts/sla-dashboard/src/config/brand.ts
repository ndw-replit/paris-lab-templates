/**
 * The ONE branding config. Edit values here to rebrand the whole app.
 * Colours are applied at runtime (see src/lib/theme.ts).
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
  appName: 'SLA & Backlog Dashboard',
};

/** firstname.lastname@emailDomain, accents removed */
export function emailFor(fullName: string): string {
  const clean = fullName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z\s-]/g, '')
    .trim()
    .split(/\s+/);
  const first = clean[0] ?? '';
  const last = clean.slice(1).join('');
  return `${first}.${last}@${brand.emailDomain}`;
}

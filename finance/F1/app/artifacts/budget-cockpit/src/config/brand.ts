export type Language = 'en' | 'fr';

export interface BrandConfig {
  companyName: string;
  shortName: string;
  logoInitials: string;
  emailDomain: string;
  appName: string;
  colors: { primary: string; accent: string; background: string };
  defaultLanguage: Language;
  headquarters: string;
  sites: string[];
}

/** The single place to rebrand the cockpit. Every screen reads from here. */
export const brand: BrandConfig = {
  companyName: 'Kestrel Facilities',
  shortName: 'Kestrel',
  logoInitials: 'KF',
  emailDomain: 'kestrel-facilities.fr',
  appName: 'Budget vs Actuals Cockpit',
  colors: {
    primary: '#1D3557',
    accent: '#E9C46A',
    background: '#FAF7F2',
  },
  defaultLanguage: 'en',
  headquarters: 'Lyon',
  sites: ['Lyon', 'Grenoble', 'Annecy', 'Saint-Etienne'],
};

export const storageKey = (name: string) =>
  `${brand.shortName.toLowerCase()}.cockpit.${name}`;

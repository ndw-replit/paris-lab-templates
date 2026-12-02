/**
 * Branding config — the single file to edit for a rebrand.
 * Every screen reads company name, initials, colours, email domain and default
 * language from here (colours are injected as CSS variables by ./theme.ts).
 */
export type Language = 'en' | 'fr';

export interface BrandConfig {
  /** Full legal/trading name shown in the header and documents. */
  companyName: string;
  /** Short name used in compact places (collapsed sidebar, tooltips). */
  shortName: string;
  /** Product name shown next to the company mark. */
  productName: string;
  /** Two or three letters rendered inside the logo mark. */
  logoInitials: string;
  /** Domain used to build staff email addresses (firstname.lastname@domain). */
  emailDomain: string;
  /** Headquarters city and operating sites. */
  headquarters: string;
  sites: string[];
  colors: {
    /** Main brand colour: sidebar, primary buttons, charts. */
    primary: string;
    /** Highlight colour: active states, focus accents, secondary chart series. */
    accent: string;
    /** App background. */
    background: string;
  };
  fontFamily: string;
  defaultLanguage: Language;
}

export const brand: BrandConfig = {
  companyName: 'Kestrel Facilities',
  shortName: 'Kestrel',
  productName: 'AP Inbox',
  logoInitials: 'KF',
  emailDomain: 'kestrel.example',
  headquarters: 'Lyon',
  sites: ['Lyon', 'Grenoble', 'Annecy', 'Saint-Etienne'],
  colors: {
    primary: '#1D3557',
    accent: '#E9C46A',
    background: '#FAF7F2',
  },
  fontFamily: 'Inter',
  defaultLanguage: 'en',
};

/** Builds a staff email address on the configured domain. */
export function staffEmail(localPart: string): string {
  return `${localPart}@${brand.emailDomain}`;
}

/**
 * Brand configuration — the single file to edit for a rebrand.
 *
 * Every screen reads company identity, colours and the default language from
 * here. Colours are applied to the CSS theme variables at startup, so changing
 * a hex value below re-themes the whole app.
 */
export const brand = {
  /** Full legal/trading name shown in the header, documents and exports. */
  companyName: 'Kestrel Facilities',
  /** Short name used in compact places (collapsed sidebar, notifications). */
  shortName: 'Kestrel',
  /** Two or three letters shown in the logo mark. */
  logoInitials: 'KF',
  /** Domain used to build people's email addresses. */
  emailDomain: 'kestrel-facilities.fr',
  /** Name of this workspace product. */
  appName: 'Prototype Studio',
  /** Name of the product being piloted (used in briefs, booking journey and AI prompts). */
  pilotProductName: 'Kestrel Fix',
  /** Headquarters city and company facts used in copy. */
  headquarters: 'Lyon',
  employeeCount: 1200,
  regions: ['Lyon', 'Grenoble', 'Annecy', 'Saint-Etienne'],
  colors: {
    primary: '#1D3557',
    accent: '#E9C46A',
    background: '#FAF7F2',
  },
  fontFamily: 'Inter',
  /** 'en' or 'fr' */
  defaultLanguage: 'en' as 'en' | 'fr',
  /** localStorage key prefix — change it when rebranding so old data is not reused. */
  storageKey: 'kestrel-prototype-studio',
} as const;

export type Brand = typeof brand;

/**
 * BRAND CONFIG — the single place to rebrand the app.
 *
 * Every screen reads company identity, colours and the default language from here.
 * Colours are applied at runtime as CSS variables by `applyBrandTheme()` (src/lib/theme.ts),
 * so changing a hex value below recolours the whole app.
 */
export const brand = {
  /** Full legal/trading name shown in the header and documents */
  companyName: 'Kestrel Facilities',
  /** Short name used in compact places (collapsed sidebar, CSV file names, storage key) */
  shortName: 'Kestrel',
  /** Two-letter mark rendered as the company logo */
  logoInitials: 'KF',
  /** Domain used to build every person's email address */
  emailDomain: 'kestrel.example',
  /** Product name shown in the header and browser title */
  appName: 'Cash-Flow & Scenario Planner',
  /** Company facts used in copy and AI prompts */
  headquarters: 'Lyon',
  sites: ['Lyon', 'Grenoble', 'Annecy', 'Saint-Etienne'],
  headcount: 1200,
  /** Brand colours (hex). Primary = navigation, headings, primary buttons. Accent = highlights. */
  colors: {
    primary: '#1D3557',
    accent: '#E9C46A',
    background: '#FAF7F2',
  },
  /** UI font family (loaded in index.html) */
  fontFamily: 'Inter',
  /** Default UI language on first load and after "Reset workspace" for new browsers */
  defaultLanguage: 'en' as 'en' | 'fr',
  /** Currency used for all amounts */
  currency: 'EUR',
} as const;

export type Brand = typeof brand;

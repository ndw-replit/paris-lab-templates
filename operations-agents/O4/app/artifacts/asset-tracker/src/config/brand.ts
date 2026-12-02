/**
 * Single source of truth for branding.
 * A rebrand (company, colours, email domain, default language) is a change to
 * this file only: the shell, emails, labels, page titles and theme colours all
 * read from here. Colours are applied to the CSS theme at startup by
 * `applyBrandTheme()` in `src/config/apply-brand.ts`.
 */
export type Lang = 'en' | 'fr';

export const brand = {
  /** Full company name shown in the header, labels and exports. */
  companyName: 'Kestrel Facilities',
  /** Short name used where space is tight (sidebar collapsed, QR labels). */
  shortName: 'Kestrel',
  /** Two or three letters shown inside the company mark. */
  logoInitials: 'KF',
  /** Product name per UI language. */
  productName: {
    en: 'Asset & Maintenance Tracker',
    fr: 'Suivi des équipements et de la maintenance',
  } as Record<Lang, string>,
  /** Domain used to build every person's email address. */
  emailDomain: 'kestrel-facilities.fr',
  /** Headquarters city (informational). */
  headquarters: 'Lyon',
  colors: {
    /** Main brand colour: sidebar, primary buttons, headings, chart "current". */
    primary: '#1D3557',
    /** Highlight colour: active nav marker, focus accents, key callouts. */
    accent: '#E9C46A',
    /** App page background. */
    background: '#FAF7F2',
  },
  /** UI font family (loaded in index.html). */
  fontFamily: 'Inter',
  /** Language used on first visit (the header toggle overrides it). */
  defaultLanguage: 'en' as Lang,
  /** Prefix for browser storage keys. Changing it starts from a fresh workspace. */
  storageKeyPrefix: 'kestrel-amt',
} as const;

export type Brand = typeof brand;

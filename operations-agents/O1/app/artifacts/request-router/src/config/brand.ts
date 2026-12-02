/**
 * BRAND CONFIG — the single file to edit for a rebrand.
 * Every screen (header, sidebar, emails, CSS colour variables, page titles,
 * default language) reads from this object. Colours are applied at runtime
 * as CSS variables, so changing the hex values here re-themes the whole app.
 */
export const brand = {
  /** Full legal/display name of the company */
  companyName: 'Kestrel Facilities',
  /** Short name used in tight spaces (collapsed sidebar, toasts) */
  shortName: 'Kestrel',
  /** Product name shown next to the company mark */
  appName: 'Request Router',
  /** Initials rendered inside the logo mark */
  logoInitials: 'KF',
  /** Domain used to build every person / requester email address */
  emailDomain: 'kestrel-facilities.fr',
  /** Headquarters city (shown in footer / about text) */
  headquarters: 'Lyon',
  colors: {
    /** Main brand colour: sidebar, primary buttons, headings */
    primary: '#1D3557',
    /** Highlight colour: active states, key accents, focus details */
    accent: '#E9C46A',
    /** App background */
    background: '#FAF7F2',
  },
  /** UI font family (loaded from Google Fonts in index.html) */
  fontFamily: 'Inter',
  /** Language used on first load (before the user picks EN/FR): 'en' | 'fr' */
  defaultLanguage: 'en' as 'en' | 'fr',
  /** Prefix for every localStorage key the app writes */
  storageKey: 'kestrel-request-router',
} as const;

export type Brand = typeof brand;

/** Build an email address on the company domain from a local part. */
export function companyEmail(localPart: string): string {
  return `${localPart}@${brand.emailDomain}`;
}

/**
 * Branding config: the single place to rebrand the app.
 * Every screen reads company name, initials, colours, email domain and default language from here.
 * Colours are hex; the theme (index.css variables) is derived from them at runtime by applyBrandTheme().
 */
export const brand = {
  companyName: "Kestrel Facilities",
  shortName: "Kestrel",
  logoInitials: "KF",
  productName: "Payroll & Expense Audit Checker",
  headquarters: "Lyon",
  sites: ["Lyon", "Grenoble", "Annecy", "Saint-Etienne"] as const,
  headcount: 1200,
  emailDomain: "kestrel-facilities.fr",
  colors: {
    primary: "#1D3557",
    accent: "#E9C46A",
    background: "#FAF7F2",
  },
  fontFamily: "Inter",
  defaultLanguage: "en" as "en" | "fr",
  currency: "EUR",
  /** Workspace "today": all new timestamps use this date with the current time of day. */
  today: "2026-11-27",
  timeZone: "Europe/Paris",
} as const;

export type Brand = typeof brand;

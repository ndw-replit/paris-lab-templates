/** Single brand configuration. Change these values to rebrand the whole app. */
export const brand = {
  appName: "Onboarding Hub",
  companyName: "Kestrel Facilities",
  shortName: "Kestrel",
  logoInitials: "KF",
  emailDomain: "kestrelfacilities.fr",
  headquarters: "Lyon",
  colors: {
    primary: "#1D3557",
    accent: "#E9C46A",
    background: "#FAF7F2",
  },
  fontFamily: "Inter",
  defaultLanguage: "en" as "en" | "fr",
};

export function emailFor(name: string): string {
  const clean = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .join(".");
  return `${clean}@${brand.emailDomain}`;
}

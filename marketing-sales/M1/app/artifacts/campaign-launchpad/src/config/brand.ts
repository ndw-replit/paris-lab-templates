// Single source of truth for brand identity. Changing this file rebrands the whole app.
export const brand = {
  companyName: "Kestrel Facilities",
  shortName: "Kestrel",
  logoInitials: "KF",
  emailDomain: "kestrel-facilities.fr",
  appName: "Campaign Launchpad",
  defaultLanguage: "en" as "en" | "fr",
  colors: {
    primary: "#1D3557",
    accent: "#E9C46A",
    background: "#FAF7F2",
  },
};

export function personEmail(firstName: string, lastName: string): string {
  const clean = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
  return `${clean(firstName)}.${clean(lastName)}@${brand.emailDomain}`;
}

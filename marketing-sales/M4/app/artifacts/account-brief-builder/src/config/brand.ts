/**
 * Single branding config. Change values here to rebrand the whole app:
 * header mark, company name, document titles, exported brief header,
 * email addresses and the runtime colour theme all read from this object.
 */
export const brand = {
  companyName: "Kestrel Facilities",
  shortName: "Kestrel",
  productName: "Account Brief Builder",
  logoInitials: "KF",
  emailDomain: "kestrel.example",
  colors: {
    primary: "#1D3557",
    accent: "#E9C46A",
    background: "#FAF7F2",
  },
  defaultLanguage: "en" as "en" | "fr",
  fontFamily: "Inter",
};

export type Brand = typeof brand;

export function emailFor(firstName: string, lastName: string): string {
  const norm = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z]/g, "");
  return `${norm(firstName)}.${norm(lastName)}@${brand.emailDomain}`;
}

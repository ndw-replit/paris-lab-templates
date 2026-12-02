export const brand = {
  productName: "Triage Desk",
  companyName: "Kestrel Facilities",
  shortName: "Kestrel",
  logoInitials: "KF",
  emailDomain: "kestrel-facilities.fr",
  colors: { primary: "#1D3557", accent: "#E9C46A", background: "#FAF7F2" },
  /** Google Fonts family name; loaded at startup and used for all UI text. */
  fontFamily: "Inter",
  defaultLanguage: "en" as "en" | "fr",
};

export function emailFor(name: string) {
  const local = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .join(".");
  return `${local}@${brand.emailDomain}`;
}

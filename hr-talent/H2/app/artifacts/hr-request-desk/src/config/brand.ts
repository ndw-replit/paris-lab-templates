// Single source of brand identity. Changing this file rebrands the whole desk.
export const brand = {
  companyName: "Kestrel Facilities",
  shortName: "Kestrel",
  logoInitials: "KF",
  emailDomain: "kestrel-facilities.fr",
  colors: {
    primary: "#1D3557",
    accent: "#E9C46A",
    background: "#FAF7F2",
  },
  defaultLanguage: "en" as "en" | "fr",
  storageKeyPrefix: "kestrel-hr-desk",
};

export function emailFor(name: string): string {
  const local = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ".");
  return `${local}@${brand.emailDomain}`;
}

export function storageKey(suffix: string): string {
  return `${brand.storageKeyPrefix}:${suffix}`;
}

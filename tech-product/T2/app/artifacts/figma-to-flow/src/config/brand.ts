/** Single source of truth for branding. Edit this file to rebrand the whole app. */
export const brand = {
  productName: "Figma-to-Flow",
  companyName: "Kestrel Facilities",
  shortName: "Kestrel",
  logoInitials: "KF",
  emailDomain: "kestrel-facilities.fr",
  colors: {
    primary: "#1D3557",
    accent: "#E9C46A",
    background: "#FAF7F2",
  },
  fontFamily: "Inter",
  defaultLanguage: "en" as "en" | "fr",
  headquarters: "Lyon",
  sites: ["Lyon", "Grenoble", "Annecy", "Saint-Etienne"],
  headcount: 1200,
  /** Brand of the prototyped product, used ONLY inside the rendered booking-flow screens. */
  designFile: {
    productName: "Kestrel Fix",
    primary: "#0F5257",
    accent: "#F2A541",
  },
};
export type Brand = typeof brand;

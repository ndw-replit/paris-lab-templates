// All initial workspace data. "Reset workspace" restores exactly this.
import { personEmail } from "@/config/brand";
import { localDate } from "@/lib/clock";
import type {
  Activity,
  AuditEntry,
  Campaign,
  Integration,
  Intent,
  Lead,
  Pack,
  Person,
  Region,
  Scenario,
  AppNotification,
  WorkspaceState,
} from "@/store/types";

export const PEOPLE: Person[] = [
  { id: "ines", firstName: "Ines", lastName: "Morel", role: "director" },
  { id: "camille", firstName: "Camille", lastName: "Roux", role: "campaign_manager" },
  { id: "julien", firstName: "Julien", lastName: "Faure", role: "sales_exec" },
  { id: "paul", firstName: "Paul", lastName: "Girard", role: "audit" },
];
export const DEFAULT_PERSON = "camille" as const;
export const peopleEmail = (p: Person) => personEmail(p.firstName, p.lastName);

const CAMPAIGNS: Campaign[] = [
  {
    id: "cmp-schools",
    name: "Warm classrooms, lower bills",
    status: "active",
    headline: "Warm classrooms, lower bills",
    audience: "Facility managers of private schools and school groups in Auvergne-Rhone-Alpes.",
    offer: "Free energy audit plus a 3-year HVAC maintenance contract with guaranteed response times.",
    callToAction: "Book your free energy audit",
    goalMeetings: 40,
    goalDate: "2027-01-31",
    budget: 25000,
    startDate: "2026-10-01",
  },
  {
    id: "cmp-clinics",
    name: "Clinic cold-chain compliance",
    status: "planned",
    headline: "Cold-chain compliance without the night calls",
    audience: "Operations leads of private clinics and medical centres in Auvergne-Rhone-Alpes.",
    offer: "Refrigeration compliance check plus 24/7 monitoring with a 4-hour on-site response.",
    callToAction: "Schedule your compliance check",
    goalMeetings: 25,
    goalDate: "2027-05-31",
    budget: 18000,
    startDate: "2027-02-01",
  },
];

type Row = [string, string, number, Intent, Region, string, string, string];
// id, organisation, pupils, intent, region, contact name, contact title, email domain
const LEAD_ROWS: Row[] = [
  ["LD-01", "Ecole Marchand", 180, "downloaded_audit_guide", "Lyon", "Sophie Lemaire", "Facility manager", "ecole-marchand.fr"],
  ["LD-02", "College Delorme", 450, "visited_pricing", "Grenoble", "Thomas Berthier", "Head of facilities", "college-delorme.fr"],
  ["LD-03", "Lycee Carpentier", 900, "webinar", "Annecy", "Nathalie Vidal", "Estates manager", "lycee-carpentier.fr"],
  ["LD-04", "Groupe scolaire Gauthier", 1600, "downloaded_audit_guide", "Saint-Etienne", "Olivier Chevalier", "Group facilities director", "gs-gauthier.fr"],
  ["LD-05", "Ecole Brun", 2400, "requested_call", "Lyon", "Claire Fontaine", "Facility manager", "ecole-brun.fr"],
  ["LD-06", "College Lacroix", 450, "webinar", "Grenoble", "Marc Perrin", "Facility manager", "college-lacroix.fr"],
  ["LD-07", "Lycee Picard", 900, "downloaded_audit_guide", "Annecy", "Isabelle Gaillard", "Head of facilities", "lycee-picard.fr"],
  ["LD-08", "Groupe scolaire Rolland", 1600, "visited_pricing", "Saint-Etienne", "Antoine Mercier", "Group estates manager", "gs-rolland.fr"],
  ["LD-09", "Ecole Masson", 180, "webinar", "Lyon", "Julie Barbier", "Facility manager", "ecole-masson.fr"],
  ["LD-10", "College Marchal", 450, "downloaded_audit_guide", "Grenoble", "Laurent Giraud", "Facility manager", "college-marchal.fr"],
  ["LD-11", "Lycee Marchand", 900, "visited_pricing", "Annecy", "Celine Dupuis", "Estates manager", "lycee-marchand.fr"],
  ["LD-12", "Groupe scolaire Delorme", 1600, "requested_call", "Saint-Etienne", "Francois Arnaud", "Group facilities director", "gs-delorme.fr"],
  ["LD-13", "Ecole Carpentier", 180, "downloaded_audit_guide", "Lyon", "Aurelie Noel", "Facility manager", "ecole-carpentier.fr"],
  ["LD-14", "College Gauthier", 450, "visited_pricing", "Grenoble", "Pierre Lambert", "Head of facilities", "college-gauthier.fr"],
  ["LD-15", "Lycee Brun", 900, "webinar", "Annecy", "Emilie Robin", "Estates manager", "lycee-brun.fr"],
  ["LD-16", "Groupe scolaire Lacroix", 1600, "downloaded_audit_guide", "Saint-Etienne", "Nicolas Fabre", "Group facilities director", "gs-lacroix.fr"],
  ["LD-17", "Ecole Picard", 180, "visited_pricing", "Lyon", "Helene Bonnet", "Facility manager", "ecole-picard.fr"],
  ["LD-18", "College Rolland", 900, "requested_call", "Grenoble", "David Rey", "Head of facilities", "college-rolland.fr"],
  ["LD-19", "Lycee Masson", 900, "downloaded_audit_guide", "Annecy", "Sandrine Collet", "Estates manager", "lycee-masson.fr"],
  ["LD-20", "Groupe scolaire Marchal", 1600, "visited_pricing", "Saint-Etienne", "Stephane Brunet", "Group estates manager", "gs-marchal.fr"],
];

function activitiesFor(n: number, intent: Intent): Activity[] {
  const base = 6 + ((n * 3) % 20); // October day
  const acts: Activity[] = [];
  const id = (k: number) => `act-${String(n).padStart(2, "0")}-${k}`;
  if (intent === "downloaded_audit_guide") {
    acts.push({ id: id(1), at: localDate(2026, 10, base, 10, 14), kind: "downloaded_audit_guide", source: "HubSpot" });
    if (n % 2 === 0) acts.push({ id: id(2), at: localDate(2026, 11, 3 + (n % 9), 8, 42), kind: "email_opened", source: "Gmail", note: "Audit checklist follow-up" });
  } else if (intent === "webinar") {
    acts.push({ id: id(1), at: localDate(2026, 10, base, 16, 5), kind: "downloaded_audit_guide", source: "HubSpot" });
    acts.push({ id: id(2), at: localDate(2026, 10, 29, 14, 0), kind: "webinar", source: "HubSpot", note: "Webinar: cutting school heating costs" });
  } else if (intent === "visited_pricing") {
    acts.push({ id: id(1), at: localDate(2026, 10, base, 9, 31), kind: "email_opened", source: "Gmail", note: "Campaign launch email" });
    acts.push({ id: id(2), at: localDate(2026, 11, 4 + (n % 12), 11, 18), kind: "visited_pricing", source: "HubSpot" });
  } else {
    acts.push({ id: id(1), at: localDate(2026, 10, base, 13, 22), kind: "downloaded_audit_guide", source: "HubSpot" });
    acts.push({ id: id(2), at: localDate(2026, 11, 9, 15, 40), kind: "visited_pricing", source: "HubSpot" });
    acts.push({ id: id(3), at: localDate(2026, 11, 24 + (n % 3), 9, 5), kind: "requested_call", source: "HubSpot", note: "Call-back form on campaign page" });
  }
  return acts;
}

const LEADS: Lead[] = LEAD_ROWS.map(([id, organisation, pupils, intent, region, contactName, contactTitle, domain], i) => {
  const [first, last] = contactName.toLowerCase().split(" ");
  return {
    id,
    campaignId: "cmp-schools",
    organisation,
    pupils,
    intent,
    region,
    contactName,
    contactTitle,
    contactEmail: `${first}.${last}@${domain}`,
    ownerId: null,
    nextCallDate: null,
    outcome: "not_contacted",
    importedFrom: "HubSpot",
    createdBy: "hubspot",
    createdAt: localDate(2026, 10, 14, 9, 12),
    activities: activitiesFor(i + 1, intent),
  };
});

const COPY = {
  headline: CAMPAIGNS[0].headline,
  audience: CAMPAIGNS[0].audience,
  offer: CAMPAIGNS[0].offer,
  callToAction: CAMPAIGNS[0].callToAction,
};

const PACKS: Pack[] = [
  {
    id: "pack-w47",
    week: "W47",
    campaignId: "cmp-schools",
    status: "rejected",
    createdBy: "camille",
    createdAt: localDate(2026, 11, 16, 9, 30),
    lastEditedBy: "camille",
    lastEditedAt: localDate(2026, 11, 18, 11, 2),
    submittedBy: "camille",
    submittedAt: localDate(2026, 11, 18, 11, 4),
    decidedBy: "ines",
    decidedAt: localDate(2026, 11, 20, 17, 46),
    rejectReason: "Openers read like the generic deck - tie each one to the school's size and the free audit.",
    copy: COPY,
    openers: [
      { leadId: "LD-05", text: "Hello, I'm calling from Kestrel about our HVAC services for schools.", source: "manual" },
      { leadId: "LD-12", text: "Hi, we help schools save energy. Do you have a minute?", source: "manual" },
      { leadId: "LD-18", text: "Hello, following up on your interest in our energy services.", source: "manual" },
      { leadId: "LD-08", text: "Hi, I'd like to present our maintenance offer for schools.", source: "manual" },
      { leadId: "LD-20", text: "Hello, we have a special campaign for schools this winter.", source: "manual" },
    ],
  },
  {
    id: "pack-w48",
    week: "W48",
    campaignId: "cmp-schools",
    status: "draft",
    createdBy: "camille",
    createdAt: localDate(2026, 11, 26, 10, 15),
    lastEditedBy: "camille",
    lastEditedAt: localDate(2026, 11, 26, 16, 48),
    copy: COPY,
    openers: [
      { leadId: "LD-05", text: "Claire, you asked us to call - with 2,400 pupils across the Ecole Brun buildings, heating is likely your largest running cost. Can we book the free energy audit so you see the numbers before the January budget?", source: "manual" },
      { leadId: "LD-12", text: "Francois, thanks for the call request. For a 1,600-pupil group like Delorme, our free audit usually finds the boiler and ventilation hours that cost the most. Would a site visit next week work?", source: "manual" },
      { leadId: "LD-18", text: "David, you asked for a call about College Rolland. 900 pupils means a heating bill worth checking room by room - the audit is free and takes half a day on site. When suits you?", source: "manual" },
      { leadId: "LD-08", text: "Antoine, I saw you looked at our maintenance pricing. Before any quote, a free energy audit of the Rolland sites would show where 1,600 pupils' worth of heating is going. Shall we plan it?", source: "manual" },
      { leadId: "LD-20", text: "Stephane, you checked our pricing for Groupe scolaire Marchal. A free audit gives you a written savings estimate for your 1,600 pupils, with guaranteed response times if you go ahead. Worth 20 minutes?", source: "manual" },
    ],
  },
];

const SCENARIOS: Scenario[] = [
  {
    id: "scn-1",
    name: "Standard school - 600 pupils",
    pupils: 600,
    costPerPupil: 200,
    savingRate: 10,
    improvementCost: 24000,
    annualSavings: 12000,
    paybackMonths: 24,
    createdBy: "camille",
    createdAt: localDate(2026, 11, 19, 14, 20),
  },
  {
    id: "scn-2",
    name: "Ecole Brun - 2,400 pupils",
    pupils: 2400,
    costPerPupil: 200,
    savingRate: 10,
    improvementCost: 24000,
    annualSavings: 48000,
    paybackMonths: 6,
    createdBy: "camille",
    createdAt: localDate(2026, 11, 24, 15, 3),
  },
];

const INTEGRATIONS: Integration[] = [
  { id: "hubspot", status: "connected", lastSync: localDate(2026, 11, 26, 18, 30), records: 20 },
  { id: "gmail", status: "connected", lastSync: localDate(2026, 11, 26, 18, 32), records: 137 },
  { id: "ga", status: "syncing", lastSync: localDate(2026, 11, 26, 18, 35), records: 3846 },
  { id: "m365", status: "warning", lastSync: localDate(2026, 11, 26, 18, 40), records: 0 },
  { id: "replit_ai", status: "connected", lastSync: localDate(2026, 11, 26, 16, 48), records: 0 },
];

const NOTIFICATIONS: AppNotification[] = [
  { id: "ntf-1", kind: "call_request", at: localDate(2026, 11, 26, 9, 5), read: false, organisation: "College Rolland", leadId: "LD-18" },
  { id: "ntf-2", kind: "call_request", at: localDate(2026, 11, 25, 9, 5), read: false, organisation: "Groupe scolaire Delorme", leadId: "LD-12" },
  { id: "ntf-3", kind: "call_request", at: localDate(2026, 11, 24, 9, 5), read: false, organisation: "Ecole Brun", leadId: "LD-05" },
  { id: "ntf-4", kind: "integration_warning", at: localDate(2026, 11, 26, 18, 40), read: false },
  { id: "ntf-5", kind: "pack_rejected", at: localDate(2026, 11, 20, 17, 46), read: true, week: "W47", personId: "ines" },
];

const AUDIT: AuditEntry[] = [
  { id: "aud-001", at: localDate(2026, 10, 14, 9, 12), personId: "camille", role: "campaign_manager", action: "import", recordType: "lead", recordId: "LD-01 - LD-20", recordLabel: "HubSpot", after: { k: "number", v: "20" } },
  { id: "aud-002", at: localDate(2026, 11, 16, 9, 30), personId: "camille", role: "campaign_manager", action: "create", recordType: "pack", recordId: "pack-w47", recordLabel: "W47", after: { k: "status", v: "draft" } },
  { id: "aud-003", at: localDate(2026, 11, 18, 11, 4), personId: "camille", role: "campaign_manager", action: "submit", recordType: "pack", recordId: "pack-w47", recordLabel: "W47", before: { k: "status", v: "draft" }, after: { k: "status", v: "submitted" } },
  { id: "aud-004", at: localDate(2026, 11, 19, 14, 20), personId: "camille", role: "campaign_manager", action: "scenario_saved", recordType: "scenario", recordId: "scn-1", recordLabel: "Standard school - 600 pupils", after: { k: "text", v: "12,000 / 24" } },
  { id: "aud-005", at: localDate(2026, 11, 20, 17, 46), personId: "ines", role: "director", action: "reject", recordType: "pack", recordId: "pack-w47", recordLabel: "W47", before: { k: "status", v: "submitted" }, after: { k: "status", v: "rejected" }, note: "Openers read like the generic deck - tie each one to the school's size and the free audit." },
  { id: "aud-006", at: localDate(2026, 11, 24, 15, 3), personId: "camille", role: "campaign_manager", action: "scenario_saved", recordType: "scenario", recordId: "scn-2", recordLabel: "Ecole Brun - 2,400 pupils", after: { k: "text", v: "48,000 / 6" } },
  { id: "aud-007", at: localDate(2026, 11, 26, 10, 15), personId: "camille", role: "campaign_manager", action: "create", recordType: "pack", recordId: "pack-w48", recordLabel: "W48", after: { k: "status", v: "draft" } },
  { id: "aud-008", at: localDate(2026, 11, 26, 18, 30), personId: "camille", role: "campaign_manager", action: "integration_refresh", recordType: "integration", recordId: "hubspot", recordLabel: "HubSpot", after: { k: "integration_status", v: "connected" } },
  { id: "aud-009", at: localDate(2026, 11, 26, 18, 40), personId: "ines", role: "director", action: "integration_refresh", recordType: "integration", recordId: "m365", recordLabel: "Microsoft 365", after: { k: "integration_status", v: "warning" } },
];

export function createSeed(): WorkspaceState {
  return JSON.parse(
    JSON.stringify({
      campaigns: CAMPAIGNS,
      leads: LEADS,
      packs: PACKS,
      scenarios: SCENARIOS,
      integrations: INTEGRATIONS,
      notifications: NOTIFICATIONS,
      audit: AUDIT,
    }),
  ) as WorkspaceState;
}

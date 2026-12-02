// All seed data for the Dispatch Board workspace.
export type Role = "director" | "dispatcher" | "fleet" | "auditor";
export type Area = "Lyon" | "Grenoble" | "Annecy" | "Saint-Etienne";
export type Skill = "HVAC" | "electrical" | "plumbing";
export type Progress = "planned" | "ready" | "in_progress" | "done";
export type ProposalStatus = "draft" | "submitted" | "approved" | "rejected";
export type ProposalType = "reassignment" | "resource" | "vehicle";
export type CheckName = "area" | "skill" | "vehicle" | "overlap";

export const AREAS: Area[] = ["Lyon", "Grenoble", "Annecy", "Saint-Etienne"];
export const SKILLS: Skill[] = ["HVAC", "electrical", "plumbing"];
export const PROGRESS: Progress[] = ["planned", "ready", "in_progress", "done"];
export const DATES = ["2026-11-27", "2026-11-28", "2026-11-30"];

export interface Person {
  id: string;
  name: string;
  role: Role;
}
export interface Job {
  id: string;
  date: string;
  area: Area;
  skill: Skill;
  start: string;
  crewId: string | null;
  /** vehicle assigned to this job specifically (overrides the crew vehicle) */
  vehicleId?: string;
  site: string;
  address: string;
  description: string;
  progress: Progress;
}
export interface Crew {
  id: string;
  name: string;
  area: Area;
  skill: Skill;
  vehicleId: string | null;
  availFrom: string;
  availTo: string;
  lead: string;
  headcount: number;
}
export interface Vehicle {
  id: string;
  model: string;
  plate: string;
}
export interface Asset {
  id: string;
  type: string;
  area: Area;
  site: string;
  lastService: string;
  nextDue: string;
}
export interface ExternalOption {
  id: string;
  kind: "vehicle" | "crew";
  label: string;
  condition: string;
  crew?: Omit<Crew, "id" | "name" | "lead" | "headcount">;
}
export interface Dependency {
  optionId: string;
  confirmed: boolean;
}
export interface Proposal {
  id: string;
  type: ProposalType;
  jobIds: string[];
  conflicts: CheckName[];
  targetCrewId: string | null;
  proposedCrewId: string | null;
  proposedVehicleId: string | null;
  resourceChanges?: { area?: Area; skill?: Skill; availFrom?: string; availTo?: string };
  dependencies: Dependency[];
  note: string;
  aiDrafted: boolean;
  createdBy: string;
  lastEditedBy: string;
  createdAt: string;
  updatedAt: string;
  deadline: string;
  status: ProposalStatus;
  rejectionReason?: string;
  applied?: { applied: string[]; unresolved: string[] };
}
export type AuditAction =
  | "create"
  | "edit"
  | "ai_draft"
  | "submit"
  | "approve"
  | "reject"
  | "role_switch"
  | "integration_refresh"
  | "reset"
  | "progress_update";
export type AuditValue = string | number | boolean | null;
export interface AuditEntry {
  id: string;
  ts: string;
  personId: string;
  role: Role;
  action: AuditAction;
  record: string;
  before?: Record<string, AuditValue>;
  after?: Record<string, AuditValue>;
}
export interface Integration {
  id: string;
  name: string;
  purposeKey: string;
  status: "connected" | "warning";
  lastSync: string;
  records: number;
  messageKey?: string;
}

export const PEOPLE: Person[] = [
  { id: "claire", name: "Claire Fontaine", role: "director" },
  { id: "camille", name: "Camille Laurent", role: "dispatcher" },
  { id: "marc", name: "Marc Dubois", role: "fleet" },
  { id: "paul", name: "Paul Girard", role: "auditor" },
];

export const CREWS: Crew[] = [
  { id: "Crew A", name: "Crew A", area: "Lyon", skill: "HVAC", vehicleId: "VAN-01", availFrom: "08:00", availTo: "17:00", lead: "Julien Mercier", headcount: 4 },
  { id: "Crew B", name: "Crew B", area: "Lyon", skill: "electrical", vehicleId: "VAN-02", availFrom: "08:00", availTo: "17:00", lead: "Sophie Garnier", headcount: 3 },
  { id: "Crew C", name: "Crew C", area: "Grenoble", skill: "HVAC", vehicleId: "VAN-03", availFrom: "08:00", availTo: "17:00", lead: "Thomas Rey", headcount: 3 },
  { id: "Crew D", name: "Crew D", area: "Annecy", skill: "plumbing", vehicleId: null, availFrom: "08:00", availTo: "17:00", lead: "Élodie Perrin", headcount: 2 },
  { id: "Crew E", name: "Crew E", area: "Saint-Etienne", skill: "electrical", vehicleId: "VAN-05", availFrom: "08:00", availTo: "17:00", lead: "Karim Benali", headcount: 3 },
  { id: "Crew F", name: "Crew F", area: "Grenoble", skill: "electrical", vehicleId: "VAN-06", availFrom: "08:00", availTo: "17:00", lead: "Nathalie Brun", headcount: 4 },
];

export const VEHICLES: Vehicle[] = [
  { id: "VAN-01", model: "Renault Master L2H2", plate: "GA-418-KF" },
  { id: "VAN-02", model: "Peugeot Boxer 333", plate: "GB-207-KF" },
  { id: "VAN-03", model: "Renault Master L3H2", plate: "FZ-882-KF" },
  { id: "VAN-05", model: "Citroën Jumper 35", plate: "GC-115-KF" },
  { id: "VAN-06", model: "Renault Trafic L2", plate: "GD-640-KF" },
];

export const EXTERNAL_OPTIONS: ExternalOption[] = [
  { id: "RENTAL-VAN", kind: "vehicle", label: "Rental van for Crew D", condition: "subject to confirmed availability" },
  {
    id: "SUB-SE-PLUMB",
    kind: "crew",
    label: "Qualified Saint-Etienne plumbing subcontractor",
    condition: "subject to verification",
    crew: { area: "Saint-Etienne", skill: "plumbing", vehicleId: "OWN", availFrom: "08:00", availTo: "17:00" },
  },
];

export const ASSETS: Asset[] = [
  { id: "AS-300", type: "Boiler", area: "Lyon", site: "Kestrel Lyon, Gerland", lastService: "2026-03-10", nextDue: "2027-01-15" },
  { id: "AS-302", type: "Generator", area: "Annecy", site: "Kestrel Annecy, Seynod", lastService: "2026-05-10", nextDue: "2026-11-03" },
  { id: "AS-309", type: "Lift", area: "Grenoble", site: "Kestrel Grenoble, Presqu'île", lastService: "2026-04-10", nextDue: "2026-11-10" },
  { id: "AS-347", type: "Air handler", area: "Saint-Etienne", site: "Kestrel Saint-Etienne, Châteaucreux", lastService: "2026-06-10", nextDue: "2026-11-17" },
];

type JobSeed = [string, Area, Skill, string, string | null, Progress, string, string, string];
const T = "2026-11-28";
const TODAYD = "2026-11-27";

const tomorrow: JobSeed[] = [
  ["JOB-900", "Lyon", "HVAC", "08:00", "Crew A", "ready", "Hôtel-Dieu Offices", "1 place de l'Hôpital, 69002 Lyon", "Rooftop AHU filter change and belt inspection"],
  ["JOB-901", "Lyon", "electrical", "08:00", "Crew B", "ready", "Part-Dieu Tower B", "129 rue Servient, 69003 Lyon", "Distribution board thermal scan, level 14"],
  ["JOB-902", "Grenoble", "HVAC", "08:00", "Crew C", "planned", "Europole Business Centre", "29 rue Pierre Sémard, 38000 Grenoble", "Chiller refrigerant leak test"],
  ["JOB-903", "Grenoble", "electrical", "08:00", "Crew F", "ready", "Minatec Campus", "3 parvis Louis Néel, 38000 Grenoble", "Emergency lighting circuit test"],
  ["JOB-904", "Saint-Etienne", "electrical", "08:00", "Crew E", "ready", "Cité du Design Annex", "3 rue Javelin Pagnon, 42000 Saint-Etienne", "UPS battery replacement"],
  ["JOB-905", "Lyon", "HVAC", "10:00", "Crew A", "planned", "Confluence Retail Park", "112 cours Charlemagne, 69002 Lyon", "Heat pump defrost cycle fault"],
  ["JOB-906", "Annecy", "plumbing", "10:00", "Crew D", "planned", "Bonlieu Conference Hall", "1 rue Jean Jaurès, 74000 Annecy", "Backflow preventer annual test"],
  ["JOB-907", "Grenoble", "HVAC", "10:00", "Crew C", "ready", "CHU Grenoble Wing C", "Boulevard de la Chantourne, 38700 La Tronche", "Isolation room pressure balancing"],
  ["JOB-908", "Grenoble", "electrical", "10:00", "Crew F", "planned", "Bastille Car Park", "Quai Stéphane Jay, 38000 Grenoble", "EV charger fault, bays 12 to 16"],
  ["JOB-909", "Saint-Etienne", "electrical", "10:00", "Crew E", "planned", "Geoffroy-Guichard Offices", "14 rue Paul et Pierre Guichard, 42000 Saint-Etienne", "Floodlight contactor replacement"],
  ["JOB-910", "Lyon", "HVAC", "13:00", "Crew A", "ready", "Brotteaux Medical Centre", "12 boulevard des Brotteaux, 69006 Lyon", "Cold room compressor service"],
  ["JOB-911", "Lyon", "electrical", "13:00", "Crew B", "planned", "Vaise Data Hall", "21 rue Sergent Michel Berthet, 69009 Lyon", "Busbar torque check"],
  ["JOB-912", "Saint-Etienne", "plumbing", "13:00", null, "planned", "Carnot Residence", "8 place Carnot, 42000 Saint-Etienne", "Burst riser isolation and repair"],
  ["JOB-913", "Annecy", "plumbing", "13:00", "Crew D", "planned", "Lac Annecy Aquatic Centre", "15 avenue du Rhône, 74000 Annecy", "Pool plant pump seal replacement"],
  ["JOB-914", "Saint-Etienne", "electrical", "13:00", "Crew E", "ready", "Manufacture Plaine Achille", "2 rue Claudius Ravachol, 42000 Saint-Etienne", "Lift motor supply isolation"],
  ["JOB-915", "Lyon", "HVAC", "15:00", "Crew A", "planned", "Croix-Rousse Library", "2 place Bellevue, 69004 Lyon", "Radiator valve replacement, reading rooms"],
  ["JOB-916", "Lyon", "electrical", "15:00", "Crew B", "ready", "Gerland Biotech Park", "60 avenue Tony Garnier, 69007 Lyon", "Lab socket RCD testing"],
  ["JOB-917", "Grenoble", "HVAC", "15:00", "Crew C", "planned", "Grand Place Mall", "55 Grand Place, 38100 Grenoble", "Air curtain motor fault"],
  ["JOB-918", "Grenoble", "electrical", "15:00", "Crew F", "ready", "Inovallée Building 4", "4 chemin du Vieux Chêne, 38240 Meylan", "Generator changeover switch test"],
  ["JOB-919", "Saint-Etienne", "electrical", "15:00", "Crew E", "planned", "Hôpital Nord Annex", "Avenue Albert Raimond, 42270 Saint-Priest-en-Jarez", "Theatre lighting ballast replacement"],
];

const today: JobSeed[] = [
  ["JOB-880", "Lyon", "HVAC", "08:00", "Crew A", "done", "Bellecour Offices", "24 place Bellecour, 69002 Lyon", "Boiler burner nozzle replacement"],
  ["JOB-881", "Lyon", "HVAC", "10:00", "Crew A", "done", "Perrache Hub", "14 cours de Verdun, 69002 Lyon", "Fan coil condensate pump"],
  ["JOB-882", "Lyon", "HVAC", "13:00", "Crew A", "in_progress", "Monplaisir Clinic", "45 avenue des Frères Lumière, 69008 Lyon", "VRF outdoor unit fault code E4"],
  ["JOB-883", "Lyon", "HVAC", "15:00", "Crew A", "ready", "Saint-Jean Archives", "3 rue de la Bombarde, 69005 Lyon", "Humidity control calibration"],
  ["JOB-884", "Lyon", "electrical", "08:00", "Crew B", "done", "Part-Dieu Tower A", "129 rue Servient, 69003 Lyon", "Lighting control panel firmware"],
  ["JOB-885", "Lyon", "electrical", "10:00", "Crew B", "done", "Villeurbanne Depot", "18 rue Francis de Pressensé, 69100 Villeurbanne", "Three-phase socket installation"],
  ["JOB-886", "Lyon", "electrical", "13:00", "Crew B", "in_progress", "Terreaux Town Hall Annex", "1 place de la Comédie, 69001 Lyon", "Emergency exit sign circuit"],
  ["JOB-887", "Lyon", "electrical", "15:00", "Crew B", "ready", "Guillotière Social Centre", "9 place Gabriel Péri, 69007 Lyon", "Consumer unit replacement"],
  ["JOB-888", "Grenoble", "HVAC", "08:00", "Crew C", "done", "Grenoble Congress Centre", "1 esplanade Andry Farcy, 38000 Grenoble", "AHU heat recovery wheel"],
  ["JOB-889", "Grenoble", "HVAC", "10:00", "Crew C", "done", "Polygone Scientifique B12", "17 avenue des Martyrs, 38000 Grenoble", "Clean room temperature drift"],
  ["JOB-890", "Grenoble", "HVAC", "13:00", "Crew C", "in_progress", "Saint-Martin-d'Hères Campus", "621 avenue Centrale, 38400 Saint-Martin-d'Hères", "Lecture hall ventilation balancing"],
  ["JOB-891", "Grenoble", "HVAC", "15:00", "Crew C", "ready", "Caserne de Bonne Offices", "35 rue Hébert, 38000 Grenoble", "Split unit gas top-up"],
  ["JOB-892", "Grenoble", "electrical", "08:00", "Crew F", "done", "Echirolles Logistics", "12 rue du Drac, 38130 Echirolles", "Dock leveller supply fault"],
  ["JOB-893", "Grenoble", "electrical", "13:00", "Crew F", "in_progress", "Mistral Library", "8 avenue Rhin et Danube, 38100 Grenoble", "Lighting retrofit, floor 2"],
  ["JOB-894", "Grenoble", "electrical", "15:00", "Crew F", "ready", "Hubert Dubedout Stadium", "Rue Lavoisier, 38100 Grenoble", "Turnstile power supply check"],
  ["JOB-895", "Saint-Etienne", "electrical", "08:00", "Crew E", "done", "Saint-Etienne Châteaucreux", "Place Fourneyron, 42000 Saint-Etienne", "Platform canopy lighting"],
  ["JOB-896", "Saint-Etienne", "electrical", "10:00", "Crew E", "done", "Musée d'Art Moderne Annex", "Rue Fernand Léger, 42270 Saint-Priest-en-Jarez", "Gallery track lighting fault"],
  ["JOB-897", "Saint-Etienne", "electrical", "13:00", "Crew E", "in_progress", "Bellevue Business Park", "22 rue Bergson, 42000 Saint-Etienne", "Generator load bank test"],
];

const toJob =
  (date: string) =>
  ([id, area, skill, start, crewId, progress, site, address, description]: JobSeed): Job => ({
    id,
    date,
    area,
    skill,
    start,
    crewId,
    progress,
    site,
    address,
    description,
  });

export const JOBS: Job[] = [...today.map(toJob(TODAYD)), ...tomorrow.map(toJob(T))];

const DL = "2026-11-27T18:00:00";

export const PROPOSALS: Proposal[] = [
  {
    id: "CHG-101",
    type: "vehicle",
    jobIds: ["JOB-906", "JOB-913"],
    conflicts: ["vehicle"],
    targetCrewId: "Crew D",
    proposedCrewId: null,
    proposedVehicleId: "RENTAL-VAN",
    dependencies: [{ optionId: "RENTAL-VAN", confirmed: false }],
    note: "Crew D has no van for Saturday. Book a rental van from the Annecy agency for both Annecy jobs.",
    aiDrafted: false,
    createdBy: "marc",
    lastEditedBy: "marc",
    createdAt: "2026-11-27T08:42:00",
    updatedAt: "2026-11-27T09:05:00",
    deadline: DL,
    status: "submitted",
  },
  {
    id: "CHG-102",
    type: "reassignment",
    jobIds: ["JOB-912"],
    conflicts: ["skill", "area"],
    targetCrewId: null,
    proposedCrewId: "SUB-SE-PLUMB",
    proposedVehicleId: null,
    dependencies: [{ optionId: "SUB-SE-PLUMB", confirmed: false }],
    note: "No roster crew covers Saint-Etienne plumbing. Hand JOB-912 to the qualified subcontractor once their certification is verified.",
    aiDrafted: false,
    createdBy: "camille",
    lastEditedBy: "camille",
    createdAt: "2026-11-27T09:18:00",
    updatedAt: "2026-11-27T09:18:00",
    deadline: DL,
    status: "draft",
  },
];

export const AUDIT: AuditEntry[] = [
  { id: "AUD-0001", ts: "2026-11-27T06:30:00", personId: "camille", role: "dispatcher", action: "integration_refresh", record: "SAP", after: { records: 42 } },
  { id: "AUD-0002", ts: "2026-11-27T07:15:00", personId: "camille", role: "dispatcher", action: "integration_refresh", record: "Microsoft 365", after: { records: 6 } },
  { id: "AUD-0003", ts: "2026-11-27T08:42:00", personId: "marc", role: "fleet", action: "create", record: "CHG-101", after: { status: "draft", vehicle: "RENTAL-VAN" } },
  { id: "AUD-0004", ts: "2026-11-27T09:05:00", personId: "marc", role: "fleet", action: "submit", record: "CHG-101", before: { status: "draft" }, after: { status: "submitted" } },
  { id: "AUD-0005", ts: "2026-11-27T09:18:00", personId: "camille", role: "dispatcher", action: "create", record: "CHG-102", after: { status: "draft", crew: "SUB-SE-PLUMB" } },
];

export const INTEGRATIONS: Integration[] = [
  { id: "m365", name: "Microsoft 365", purposeKey: "int.m365", status: "connected", lastSync: "2026-11-27T07:15:00", records: 6 },
  { id: "sap", name: "SAP", purposeKey: "int.sap", status: "connected", lastSync: "2026-11-27T06:30:00", records: 42 },
  { id: "gmail", name: "Gmail", purposeKey: "int.gmail", status: "warning", lastSync: "2026-11-27T08:50:00", records: 14, messageKey: "int.gmailWarn" },
  { id: "ai", name: "Replit AI", purposeKey: "int.ai", status: "connected", lastSync: "2026-11-27T08:00:00", records: 0 },
];

/**
 * Seed data for the whole workspace. "Reset workspace" restores exactly this.
 * The asset register below is the SAP extract as supplied; every date and ID is
 * kept verbatim. Descriptive fields (manufacturer, location, history evidence)
 * are derived deterministically and never alter the supplied numbers.
 *
 * Facts this data must keep (checked on 27 Nov 2026):
 * - 60 assets AS-300..AS-359, 15 per site, 4 sites.
 * - 8 overdue: Annecy 4, Grenoble 2, Saint-Etienne 2, Lyon 0.
 * - 5 overdue safety-critical (generators and lifts): AS-302, AS-309, AS-314, AS-321, AS-338.
 * - All assets start checked in at their listed site; no booking is approved.
 */
import { brand } from '@/config/brand';
import type {
  Asset,
  AssetType,
  AuditEntry,
  Booking,
  Criticality,
  CustodyEvent,
  CustodyState,
  Integration,
  AppNotification,
  Person,
  ServiceRecord,
  Site,
  Technician,
  WorkspaceData,
  Zone,
} from '@/lib/types';

/** The app's "today". All overdue maths uses this date, not the device clock. */
export const TODAY = '2026-11-27';

export const SITES: Site[] = ['Lyon', 'Grenoble', 'Annecy', 'Saint-Etienne'];
export const ASSET_TYPES: AssetType[] = [
  'Boiler',
  'Chiller',
  'Generator',
  'Lift',
  'Fire panel',
  'Air handler',
];

/** Operations / Asset register.csv (verbatim). */
const ASSET_REGISTER_CSV = `asset_id,type,site,last_service,next_service_due
AS-300,Boiler,Lyon,2026-03-10,2027-01-15
AS-301,Chiller,Grenoble,2026-04-10,2027-02-15
AS-302,Generator,Annecy,2026-05-10,2026-11-03
AS-303,Lift,Saint-Etienne,2026-06-10,2027-04-15
AS-304,Fire panel,Lyon,2026-03-10,2027-01-15
AS-305,Air handler,Grenoble,2026-04-10,2027-02-15
AS-306,Boiler,Annecy,2026-05-10,2027-03-15
AS-307,Chiller,Saint-Etienne,2026-06-10,2027-04-15
AS-308,Generator,Lyon,2026-03-10,2027-01-15
AS-309,Lift,Grenoble,2026-04-10,2026-11-10
AS-310,Fire panel,Annecy,2026-05-10,2027-03-15
AS-311,Air handler,Saint-Etienne,2026-06-10,2027-04-15
AS-312,Boiler,Lyon,2026-03-10,2027-01-15
AS-313,Chiller,Grenoble,2026-04-10,2027-02-15
AS-314,Generator,Annecy,2026-05-10,2026-11-17
AS-315,Lift,Saint-Etienne,2026-06-10,2027-04-15
AS-316,Fire panel,Lyon,2026-03-10,2027-01-15
AS-317,Air handler,Grenoble,2026-04-10,2027-02-15
AS-318,Boiler,Annecy,2026-05-10,2027-03-15
AS-319,Chiller,Saint-Etienne,2026-06-10,2027-04-15
AS-320,Generator,Lyon,2026-03-10,2027-01-15
AS-321,Lift,Grenoble,2026-04-10,2026-11-24
AS-322,Fire panel,Annecy,2026-05-10,2027-03-15
AS-323,Air handler,Saint-Etienne,2026-06-10,2027-04-15
AS-324,Boiler,Lyon,2026-03-10,2027-01-15
AS-325,Chiller,Grenoble,2026-04-10,2027-02-15
AS-326,Generator,Annecy,2026-05-10,2027-03-15
AS-327,Lift,Saint-Etienne,2026-06-10,2027-04-15
AS-328,Fire panel,Lyon,2026-03-10,2027-01-15
AS-329,Air handler,Grenoble,2026-04-10,2027-02-15
AS-330,Boiler,Annecy,2026-05-10,2026-11-03
AS-331,Chiller,Saint-Etienne,2026-06-10,2027-04-15
AS-332,Generator,Lyon,2026-03-10,2027-01-15
AS-333,Lift,Grenoble,2026-04-10,2027-02-15
AS-334,Fire panel,Annecy,2026-05-10,2027-03-15
AS-335,Air handler,Saint-Etienne,2026-06-10,2027-04-15
AS-336,Boiler,Lyon,2026-03-10,2027-01-15
AS-337,Chiller,Grenoble,2026-04-10,2027-02-15
AS-338,Generator,Annecy,2026-05-10,2026-11-10
AS-339,Lift,Saint-Etienne,2026-06-10,2027-04-15
AS-340,Fire panel,Lyon,2026-03-10,2027-01-15
AS-341,Air handler,Grenoble,2026-04-10,2027-02-15
AS-342,Boiler,Annecy,2026-05-10,2027-03-15
AS-343,Chiller,Saint-Etienne,2026-06-10,2027-04-15
AS-344,Generator,Lyon,2026-03-10,2027-01-15
AS-345,Lift,Grenoble,2026-04-10,2027-02-15
AS-346,Fire panel,Annecy,2026-05-10,2027-03-15
AS-347,Air handler,Saint-Etienne,2026-06-10,2026-11-17
AS-348,Boiler,Lyon,2026-03-10,2027-01-15
AS-349,Chiller,Grenoble,2026-04-10,2027-02-15
AS-350,Generator,Annecy,2026-05-10,2027-03-15
AS-351,Lift,Saint-Etienne,2026-06-10,2027-04-15
AS-352,Fire panel,Lyon,2026-03-10,2027-01-15
AS-353,Air handler,Grenoble,2026-04-10,2027-02-15
AS-354,Boiler,Annecy,2026-05-10,2027-03-15
AS-355,Chiller,Saint-Etienne,2026-06-10,2026-11-24
AS-356,Generator,Lyon,2026-03-10,2027-01-15
AS-357,Lift,Grenoble,2026-04-10,2027-02-15
AS-358,Fire panel,Annecy,2026-05-10,2027-03-15
AS-359,Air handler,Saint-Etienne,2026-06-10,2027-04-15`;

const CRITICALITY_BY_TYPE: Record<AssetType, Criticality> = {
  Generator: 'safety_critical',
  Lift: 'safety_critical',
  Boiler: 'high',
  Chiller: 'high',
  'Fire panel': 'high',
  'Air handler': 'standard',
};

const EQUIPMENT_BY_TYPE: Record<
  AssetType,
  { makes: [string, string][]; zone: Zone; prefix: string; contractor: string }
> = {
  Boiler: {
    makes: [
      ['Viessmann', 'Vitocrossal 300'],
      ['De Dietrich', 'C 230 Eco'],
    ],
    zone: 'plant_room',
    prefix: 'VIT',
    contractor: 'Luc Perrier',
  },
  Chiller: {
    makes: [
      ['Carrier', 'AquaSnap 30RB'],
      ['Daikin', 'EWAD-TZ'],
    ],
    zone: 'roof_deck',
    prefix: 'CHL',
    contractor: 'Luc Perrier',
  },
  Generator: {
    makes: [
      ['Kohler SDMO', 'J165K'],
      ['Cummins', 'C220 D5'],
    ],
    zone: 'yard',
    prefix: 'GEN',
    contractor: 'Emma Vidal',
  },
  Lift: {
    makes: [
      ['Schindler', '3300'],
      ['Otis', 'Gen2 Life'],
    ],
    zone: 'lift_core',
    prefix: 'LFT',
    contractor: 'Alpes Ascenseurs',
  },
  'Fire panel': {
    makes: [
      ['Siemens', 'FC2060'],
      ['Esser', 'IQ8Control'],
    ],
    zone: 'reception',
    prefix: 'FAP',
    contractor: 'Emma Vidal',
  },
  'Air handler': {
    makes: [
      ['CIAT', 'Floway Vision'],
      ['France Air', 'Kinaïr'],
    ],
    zone: 'roof_deck',
    prefix: 'AHU',
    contractor: 'Luc Perrier',
  },
};

const SITE_CODE: Record<Site, string> = {
  Lyon: 'LYO',
  Grenoble: 'GRE',
  Annecy: 'ANN',
  'Saint-Etienne': 'STE',
};

function parseRegister(): Asset[] {
  const [, ...rows] = ASSET_REGISTER_CSV.trim().split('\n');
  return rows.map((row, index) => {
    const [id, type, site, lastService, nextServiceDue] = row.split(',') as [
      string,
      AssetType,
      Site,
      string,
      string,
    ];
    const eq = EQUIPMENT_BY_TYPE[type];
    const [manufacturer, model] = eq.makes[index % 2];
    const num = Number(id.slice(3));
    return {
      id,
      type,
      site,
      lastService,
      nextServiceDue,
      criticality: CRITICALITY_BY_TYPE[type],
      manufacturer,
      model,
      serialNumber: `${eq.prefix}-${SITE_CODE[site]}-${(num * 37 + 1100).toString()}`,
      building: ['A', 'B', 'C'][index % 3],
      zone: eq.zone,
      installedYear: 2009 + (num % 13),
    };
  });
}

export const ASSETS: Asset[] = parseRegister();

function shiftDate(iso: string, years: number, months = 0, days = 0): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y + years, m - 1 + months, d + days));
  return dt.toISOString().slice(0, 10);
}

function buildServiceHistory(): ServiceRecord[] {
  const records: ServiceRecord[] = [];
  ASSETS.forEach((asset, index) => {
    const eq = EQUIPMENT_BY_TYPE[asset.type];
    const num = asset.id.slice(3);
    // Register last-service date: a historical fact from SAP, never completion evidence.
    records.push({
      id: `SH-${num}-1`,
      assetId: asset.id,
      date: asset.lastService,
      kind: 'scheduled_service',
      performedBy: eq.contractor,
      source: 'sap_import',
      evidence: null,
      isRegisterLastService: true,
    });
    // Safety-critical assets carry a statutory inspection between services.
    if (asset.criticality === 'safety_critical') {
      const inspectionDate = shiftDate(asset.lastService, 0, -5, 3);
      const missing = index % 4 === 1;
      records.push({
        id: `SH-${num}-2`,
        assetId: asset.id,
        date: inspectionDate,
        kind: 'statutory_inspection',
        performedBy: 'Bureau Alpes Contrôles',
        source: missing ? 'paper_archive' : 'sap_import',
        evidence: missing
          ? null
          : { kind: 'inspection_certificate', reference: `CR-${inspectionDate.slice(0, 4)}-${num}` },
        isRegisterLastService: false,
      });
    }
    // Previous annual service, a year before the register date.
    const previous = shiftDate(asset.lastService, -1, 0, 2);
    const missingPrevious = index % 3 === 2;
    records.push({
      id: `SH-${num}-3`,
      assetId: asset.id,
      date: previous,
      kind: 'scheduled_service',
      performedBy: eq.contractor,
      source: missingPrevious ? 'paper_archive' : 'sap_import',
      evidence: missingPrevious
        ? null
        : { kind: 'service_report', reference: `SR-${previous.slice(0, 4)}-${num}.pdf` },
      isRegisterLastService: false,
    });
  });
  return records.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export const SERVICE_HISTORY: ServiceRecord[] = buildServiceHistory();

const email = (first: string, last: string) =>
  `${first}.${last}@${brand.emailDomain}`.toLowerCase();

export const PEOPLE: Person[] = [
  { id: 'claire', name: 'Claire Fontaine', role: 'director', email: email('claire', 'fontaine'), initials: 'CF' },
  { id: 'camille', name: 'Camille Laurent', role: 'planner', email: email('camille', 'laurent'), initials: 'CL' },
  { id: 'julien', name: 'Julien Roche', role: 'coordinator', email: email('julien', 'roche'), initials: 'JR' },
  { id: 'paul', name: 'Paul Girard', role: 'auditor', email: email('paul', 'girard'), initials: 'PG' },
];

/** Person selected on first visit (the role switcher remembers changes). */
export const DEFAULT_PERSON_ID = 'camille' as const;

export const TECHNICIANS: Technician[] = [
  { id: 'luc', name: 'Luc Perrier', roleKey: 'maintenance' },
  { id: 'emma', name: 'Emma Vidal', roleKey: 'electrical' },
];

/** Suggested holders for custody check-out (free text is also allowed). */
export const CUSTODY_HOLDER_SUGGESTIONS = [
  'Luc Perrier',
  'Emma Vidal',
  'Julien Roche',
  'Alpes Ascenseurs',
  'Bureau Alpes Contrôles',
];

const BOOKINGS: Booking[] = [
  {
    id: 'BK-1001',
    assetId: 'AS-302',
    site: 'Annecy',
    technicianId: 'emma',
    slotStart: '2026-12-01T08:00',
    durationHours: 4,
    scope:
      'Annual generator service: oil and filters, coolant check, battery load test, 1-hour load-bank run, transfer switch test.',
    notes: 'Site access via the north yard gate. Notify Annecy reception 24 h ahead.',
    status: 'submitted',
    origin: 'planner',
    createdBy: 'camille',
    createdAt: '2026-11-25T09:20:00',
    lastEditedBy: 'camille',
    lastEditedAt: '2026-11-25T09:20:00',
    submittedBy: 'camille',
    submittedAt: '2026-11-25T16:10:00',
  },
  {
    id: 'BK-1002',
    assetId: 'AS-309',
    site: 'Grenoble',
    technicianId: 'luc',
    slotStart: '2026-12-02T09:00',
    durationHours: 3,
    scope:
      'Lift service: safety gear and brake check, door operator adjustment, alarm and emergency phone test.',
    notes: 'Lift to be taken out of service 08:30–12:30. Coordinate with Grenoble facilities desk.',
    status: 'submitted',
    origin: 'm365_request',
    createdBy: 'claire',
    createdAt: '2026-11-24T14:30:00',
    lastEditedBy: 'camille',
    lastEditedAt: '2026-11-25T09:40:00',
    submittedBy: 'camille',
    submittedAt: '2026-11-26T16:40:00',
  },
  {
    id: 'BK-1003',
    assetId: 'AS-330',
    site: 'Annecy',
    technicianId: 'luc',
    slotStart: '2026-12-03T13:00',
    durationHours: 3,
    scope: 'Boiler service: burner inspection, flue gas analysis, safety valve and pressure test.',
    notes: 'Heating demand is high; keep downtime under 3 hours.',
    status: 'draft',
    origin: 'planner',
    createdBy: 'julien',
    createdAt: '2026-11-26T17:05:00',
    lastEditedBy: 'julien',
    lastEditedAt: '2026-11-26T17:05:00',
  },
  {
    id: 'BK-1004',
    assetId: 'AS-355',
    site: 'Saint-Etienne',
    technicianId: 'luc',
    slotStart: '2026-11-30T10:00',
    durationHours: 4,
    scope: 'Chiller service: refrigerant leak check, condenser coil clean, compressor and controls check.',
    notes: 'Requires chiller shutdown window agreed with site.',
    status: 'rejected',
    origin: 'planner',
    createdBy: 'julien',
    createdAt: '2026-11-20T10:02:00',
    lastEditedBy: 'julien',
    lastEditedAt: '2026-11-20T10:02:00',
    submittedBy: 'julien',
    submittedAt: '2026-11-20T10:05:00',
    decidedBy: 'claire',
    decidedAt: '2026-11-24T11:15:00',
    rejectionReason: 'Shutdown window not agreed with Saint-Etienne site. Propose a slot in week 50.',
  },
];

function buildCustody(): Record<string, CustodyState> {
  const custody: Record<string, CustodyState> = {};
  for (const asset of ASSETS) {
    custody[asset.id] = { status: 'checked_in', site: asset.site, since: '2026-11-06T16:00:00' };
  }
  return custody;
}

const CUSTODY_EVENTS: CustodyEvent[] = [
  { id: 'CE-0006', assetId: 'AS-350', type: 'check_in', at: '2026-11-06T16:00:00', by: 'julien' },
  { id: 'CE-0005', assetId: 'AS-350', type: 'check_out', holder: 'Luc Perrier', expectedReturn: '2026-11-06', at: '2026-11-02T08:15:00', by: 'julien' },
  { id: 'CE-0004', assetId: 'AS-320', type: 'check_in', at: '2026-10-07T17:30:00', by: 'julien' },
  { id: 'CE-0003', assetId: 'AS-320', type: 'check_out', holder: 'Julien Roche', expectedReturn: '2026-10-07', at: '2026-10-05T07:45:00', by: 'julien' },
  { id: 'CE-0002', assetId: 'AS-308', type: 'check_in', at: '2026-09-18T15:10:00', by: 'julien' },
  { id: 'CE-0001', assetId: 'AS-308', type: 'check_out', holder: 'Emma Vidal', expectedReturn: '2026-09-18', at: '2026-09-14T08:00:00', by: 'julien' },
];

const INTEGRATIONS: Integration[] = [
  { id: 'sap', name: 'SAP', status: 'connected', lastSync: '2026-11-27T06:45:00', recordsSynced: 60 },
  { id: 'm365', name: 'Microsoft 365', status: 'syncing', lastSync: '2026-11-27T06:30:00', recordsSynced: 4 },
  { id: 'gmail', name: 'Gmail', status: 'warning', lastSync: '2026-11-26T18:05:00', recordsSynced: 8, warningKey: 'gmail_undelivered' },
  { id: 'replit_ai', name: 'Replit AI', status: 'connected', lastSync: '2026-11-26T15:12:00', recordsSynced: 3 },
];

const NOTIFICATIONS: AppNotification[] = [
  { id: 'NT-005', kind: 'overdue_alert', at: '2026-11-27T06:50:00', read: false, params: { assetId: 'AS-321', site: 'Grenoble', days: 3 }, href: '/assets/AS-321' },
  { id: 'NT-004', kind: 'sync_completed', at: '2026-11-27T06:45:00', read: false, params: { system: 'SAP', count: 60 }, href: '/admin' },
  { id: 'NT-003', kind: 'sync_warning', at: '2026-11-26T18:05:00', read: false, params: { system: 'Gmail', count: 2 }, href: '/admin' },
  { id: 'NT-002', kind: 'booking_submitted', at: '2026-11-26T16:40:00', read: true, params: { bookingId: 'BK-1002', assetId: 'AS-309', person: 'Camille Laurent' }, href: '/approvals' },
  { id: 'NT-001', kind: 'booking_rejected', at: '2026-11-24T11:15:00', read: true, params: { bookingId: 'BK-1004', assetId: 'AS-355', person: 'Claire Fontaine' }, href: '/approvals' },
];

const AUDIT: AuditEntry[] = [
  { id: 'AU-0001', seq: 1, timestamp: '2026-09-14T08:00:00', personId: 'julien', role: 'coordinator', action: 'check_out', recordType: 'asset', recordId: 'AS-308', changes: [
    { field: 'custody', type: 'custody', before: 'checked_in', after: 'checked_out' },
    { field: 'holder', type: 'text', before: null, after: 'Emma Vidal' },
    { field: 'expected_return', type: 'date', before: null, after: '2026-09-18' },
  ] },
  { id: 'AU-0002', seq: 2, timestamp: '2026-09-18T15:10:00', personId: 'julien', role: 'coordinator', action: 'check_in', recordType: 'asset', recordId: 'AS-308', changes: [
    { field: 'custody', type: 'custody', before: 'checked_out', after: 'checked_in' },
    { field: 'holder', type: 'text', before: 'Emma Vidal', after: null },
  ] },
  { id: 'AU-0003', seq: 3, timestamp: '2026-10-05T07:45:00', personId: 'julien', role: 'coordinator', action: 'check_out', recordType: 'asset', recordId: 'AS-320', changes: [
    { field: 'custody', type: 'custody', before: 'checked_in', after: 'checked_out' },
    { field: 'holder', type: 'text', before: null, after: 'Julien Roche' },
    { field: 'expected_return', type: 'date', before: null, after: '2026-10-07' },
  ] },
  { id: 'AU-0004', seq: 4, timestamp: '2026-10-07T17:30:00', personId: 'julien', role: 'coordinator', action: 'check_in', recordType: 'asset', recordId: 'AS-320', changes: [
    { field: 'custody', type: 'custody', before: 'checked_out', after: 'checked_in' },
    { field: 'holder', type: 'text', before: 'Julien Roche', after: null },
  ] },
  { id: 'AU-0005', seq: 5, timestamp: '2026-11-02T08:15:00', personId: 'julien', role: 'coordinator', action: 'check_out', recordType: 'asset', recordId: 'AS-350', changes: [
    { field: 'custody', type: 'custody', before: 'checked_in', after: 'checked_out' },
    { field: 'holder', type: 'text', before: null, after: 'Luc Perrier' },
    { field: 'expected_return', type: 'date', before: null, after: '2026-11-06' },
  ] },
  { id: 'AU-0006', seq: 6, timestamp: '2026-11-06T16:00:00', personId: 'julien', role: 'coordinator', action: 'check_in', recordType: 'asset', recordId: 'AS-350', changes: [
    { field: 'custody', type: 'custody', before: 'checked_out', after: 'checked_in' },
    { field: 'holder', type: 'text', before: 'Luc Perrier', after: null },
  ] },
  { id: 'AU-0007', seq: 7, timestamp: '2026-11-20T10:02:00', personId: 'julien', role: 'coordinator', action: 'create', recordType: 'booking', recordId: 'BK-1004', changes: [
    { field: 'status', type: 'status', before: null, after: 'draft' },
    { field: 'asset', type: 'text', before: null, after: 'AS-355' },
    { field: 'slot', type: 'datetime', before: null, after: '2026-11-30T10:00' },
    { field: 'technician', type: 'technician', before: null, after: 'luc' },
  ] },
  { id: 'AU-0008', seq: 8, timestamp: '2026-11-20T10:05:00', personId: 'julien', role: 'coordinator', action: 'submit', recordType: 'booking', recordId: 'BK-1004', changes: [
    { field: 'status', type: 'status', before: 'draft', after: 'submitted' },
  ] },
  { id: 'AU-0009', seq: 9, timestamp: '2026-11-24T11:15:00', personId: 'claire', role: 'director', action: 'reject', recordType: 'booking', recordId: 'BK-1004', changes: [
    { field: 'status', type: 'status', before: 'submitted', after: 'rejected' },
    { field: 'reason', type: 'text', before: null, after: 'Shutdown window not agreed with Saint-Etienne site. Propose a slot in week 50.' },
  ] },
  { id: 'AU-0010', seq: 10, timestamp: '2026-11-24T14:30:00', personId: 'claire', role: 'director', action: 'create', recordType: 'booking', recordId: 'BK-1002', noteKey: 'm365_request', changes: [
    { field: 'status', type: 'status', before: null, after: 'draft' },
    { field: 'asset', type: 'text', before: null, after: 'AS-309' },
    { field: 'slot', type: 'datetime', before: null, after: '2026-12-02T09:00' },
    { field: 'technician', type: 'technician', before: null, after: 'emma' },
  ] },
  { id: 'AU-0011', seq: 11, timestamp: '2026-11-25T09:20:00', personId: 'camille', role: 'planner', action: 'create', recordType: 'booking', recordId: 'BK-1001', changes: [
    { field: 'status', type: 'status', before: null, after: 'draft' },
    { field: 'asset', type: 'text', before: null, after: 'AS-302' },
    { field: 'slot', type: 'datetime', before: null, after: '2026-12-01T08:00' },
    { field: 'technician', type: 'technician', before: null, after: 'emma' },
  ] },
  { id: 'AU-0012', seq: 12, timestamp: '2026-11-25T09:40:00', personId: 'camille', role: 'planner', action: 'edit', recordType: 'booking', recordId: 'BK-1002', changes: [
    { field: 'technician', type: 'technician', before: 'emma', after: 'luc' },
  ] },
  { id: 'AU-0013', seq: 13, timestamp: '2026-11-25T16:10:00', personId: 'camille', role: 'planner', action: 'submit', recordType: 'booking', recordId: 'BK-1001', changes: [
    { field: 'status', type: 'status', before: 'draft', after: 'submitted' },
  ] },
  { id: 'AU-0014', seq: 14, timestamp: '2026-11-26T15:12:00', personId: 'camille', role: 'planner', action: 'integration_refresh', recordType: 'integration', recordId: 'replit_ai', changes: [
    { field: 'last_sync', type: 'datetime', before: '2026-11-25T09:02:00', after: '2026-11-26T15:12:00' },
  ] },
  { id: 'AU-0015', seq: 15, timestamp: '2026-11-26T16:40:00', personId: 'camille', role: 'planner', action: 'submit', recordType: 'booking', recordId: 'BK-1002', changes: [
    { field: 'status', type: 'status', before: 'draft', after: 'submitted' },
  ] },
  { id: 'AU-0016', seq: 16, timestamp: '2026-11-26T17:05:00', personId: 'julien', role: 'coordinator', action: 'create', recordType: 'booking', recordId: 'BK-1003', changes: [
    { field: 'status', type: 'status', before: null, after: 'draft' },
    { field: 'asset', type: 'text', before: null, after: 'AS-330' },
    { field: 'slot', type: 'datetime', before: null, after: '2026-12-03T13:00' },
    { field: 'technician', type: 'technician', before: null, after: 'luc' },
  ] },
  { id: 'AU-0017', seq: 17, timestamp: '2026-11-27T06:45:00', personId: 'camille', role: 'planner', action: 'integration_refresh', recordType: 'integration', recordId: 'sap', changes: [
    { field: 'last_sync', type: 'datetime', before: '2026-11-26T06:45:00', after: '2026-11-27T06:45:00' },
    { field: 'records_synced', type: 'number', before: '60', after: '60' },
  ] },
];

/** Fresh copy of the mutable workspace (bookings, custody, audit, ...). */
export function createSeedWorkspace(): WorkspaceData {
  return structuredClone({
    bookings: BOOKINGS,
    custody: buildCustody(),
    custodyEvents: CUSTODY_EVENTS,
    integrations: INTEGRATIONS,
    notifications: NOTIFICATIONS,
    audit: AUDIT,
    nextBookingNumber: 1005,
    aiDraftsGenerated: 3,
  });
}

import { brand, brandEmail } from '@/config/brand';
import type {
  AppNotification,
  AuditEntry,
  Customer,
  CustomerRequest,
  Integration,
  Person,
  PersonId,
  PriceItem,
  PriceItemId,
  Quote,
  QuoteLine,
  Version,
} from '@/data/types';

/* ---------------------------------------------------------------- people */
export const people: Person[] = [
  { id: 'thomas', name: 'Thomas Petit', role: 'cfo', emailLocal: 'thomas.petit' },
  { id: 'ines', name: 'Ines Morel', role: 'director', emailLocal: 'ines.morel' },
  { id: 'julien', name: 'Julien Faure', role: 'sales', emailLocal: 'julien.faure' },
  { id: 'paul', name: 'Paul Girard', role: 'audit', emailLocal: 'paul.girard' },
];
export const DEFAULT_PERSON: PersonId = 'julien';

export function personById(id: PersonId): Person {
  return people.find((p) => p.id === id) ?? people[2];
}

/* ------------------------------------------------- Xero price list 2027 */
export const priceList: PriceItem[] = [
  { id: 'ecall', service: 'Emergency call-out cover 24/7', unit: 'site per year', unitCode: 'sitePerYear', unitPrice: 38000 },
  { id: 'hvac', service: 'HVAC preventive maintenance', unit: 'unit per year', unitCode: 'unitPerYear', unitPrice: 1150 },
  { id: 'elec', service: 'Electrical safety inspection', unit: 'building', unitCode: 'building', unitPrice: 2400 },
  { id: 'tech', service: 'Technician hour', unit: 'hour', unitCode: 'hour', unitPrice: 78 },
  { id: 'energy', service: 'Energy audit', unit: 'site', unitCode: 'site', unitPrice: 3900 },
];
export const PRICE_LIST_YEAR = 2027;

/* ------------------------------------------------------------ customers */
export const customers: Customer[] = [
  { id: 'c-serenval', name: 'Clinique Serenval', site: 'Lyon', city: 'Lyon 8e' },
  { id: 'c-semnoz', name: 'Hôtel Le Semnoz', site: 'Annecy', city: 'Annecy' },
  { id: 'c-jeanmoulin', name: 'Groupe Scolaire Jean-Moulin', site: 'Grenoble', city: 'Échirolles' },
  { id: 'c-rhonelog', name: 'Rhône Logistique Saint-Priest', site: 'Lyon', city: 'Saint-Priest' },
  { id: 'c-tilleuls', name: 'Résidence Les Tilleuls', site: 'Saint-Etienne', city: 'Saint-Etienne' },
  { id: 'c-alpinea', name: 'Alpinéa Assurances', site: 'Grenoble', city: 'Grenoble' },
  { id: 'c-aquaforez', name: 'Centre Aquatique Loire-Forez', site: 'Saint-Etienne', city: 'Montbrison' },
  { id: 'c-inovallee', name: 'Campus Inovallée', site: 'Grenoble', city: 'Meylan' },
  { id: 'c-bellecour', name: "Hôtel Bellecour Presqu'île", site: 'Lyon', city: 'Lyon 2e' },
  { id: 'c-bonlieu', name: 'Médiathèque Bonlieu', site: 'Annecy', city: 'Annecy' },
  { id: 'c-vercors', name: 'Vercors Biotech', site: 'Grenoble', city: 'Sassenage' },
];

export function customerById(id: string): Customer | undefined {
  return customers.find((c) => c.id === id);
}

/* ------------------------------------------------- customer requests */
const ines = `Ines Morel <${brandEmail('ines.morel')}>`;
const julien = `Julien Faure <${brandEmail('julien.faure')}>`;

export const customerRequests: CustomerRequest[] = [
  {
    id: 'r-serenval',
    customerId: 'c-serenval',
    source: 'gmail',
    from: `Purchasing <${brandEmail('purchasing')}>`,
    to: ines,
    date: '2026-11-24T09:15:00',
    subject: 'Quote request – Clinique Serenval',
    body: 'Hello, please quote 24/7 emergency call-out cover for 2 sites, preventive maintenance for 60 HVAC units and 4 electrical safety inspections, as a 3-year contract. We expect at least 12% discount. Purchasing, Clinique Serenval',
  },
  {
    id: 'r-inovallee',
    customerId: 'c-inovallee',
    source: 'hubspot',
    from: 'HubSpot deal · Campus Inovallée — FM renewal 2027',
    to: julien,
    date: '2026-10-02T16:40:00',
    subject: 'Deal note – campus maintenance renewal',
    body: 'Call with Mathilde Roux (site services manager). Campus of 4 buildings in Meylan, 46 rooftop HVAC units, one central plant room needing 24/7 call-out. Wants an energy audit on two buildings ahead of the tertiary decree reporting. Current provider at roughly 9% below our list; she asked us to "sharpen the pencil" on a multi-year deal.',
  },
  {
    id: 'r-alpinea',
    customerId: 'c-alpinea',
    source: 'gmail',
    from: 'Services Généraux Alpinéa <services.generaux@alpinea-assurances.fr>',
    to: julien,
    date: '2026-10-07T10:05:00',
    subject: 'Demande de devis – maintenance siège Grenoble',
    body: 'Bonjour, nous souhaitons un devis pour la maintenance préventive de 30 unités CVC, 3 contrôles électriques et un audit énergétique sur notre siège, contrat d’un an pour commencer. Notre budget est contraint, une remise significative sera nécessaire. Cordialement, Claire Benoît',
  },
  {
    id: 'r-bonlieu',
    customerId: 'c-bonlieu',
    source: 'hubspot',
    from: 'HubSpot deal · Médiathèque Bonlieu — public tender lot 3',
    to: ines,
    date: '2026-10-12T11:30:00',
    subject: 'Deal note – tender lot 3 (technical maintenance)',
    body: 'Lot 3 of the Annecy public tender: 16 HVAC units, 2 electrical inspections per year and a pool of 60 technician hours for ad-hoc works. Two-year term. Price is weighted at 40%; rate card compliance matters more than discount.',
  },
  {
    id: 'r-semnoz',
    customerId: 'c-semnoz',
    source: 'gmail',
    from: 'Direction Technique <technique@hotel-semnoz.fr>',
    to: ines,
    date: '2026-10-19T08:52:00',
    subject: 'Contrat maintenance 2027 – Hôtel Le Semnoz',
    body: 'Bonjour Madame Morel, suite à notre visite, merci de nous chiffrer la maintenance de nos 24 unités de climatisation, 2 contrôles électriques et un forfait de 120 heures de technicien, sur 3 ans. Nous comptons sur un geste commercial. Bien cordialement, Marc Duval',
  },
  {
    id: 'r-jeanmoulin',
    customerId: 'c-jeanmoulin',
    source: 'hubspot',
    from: 'HubSpot deal · Groupe Scolaire Jean-Moulin',
    to: julien,
    date: '2026-10-21T14:15:00',
    subject: 'Deal note – school group, 6 buildings',
    body: 'Échirolles school group, 6 buildings. Needs annual electrical safety inspections on every building, maintenance on 18 HVAC units and one energy audit. Two-year term aligned with the municipal budget cycle.',
  },
  {
    id: 'r-rhonelog',
    customerId: 'c-rhonelog',
    source: 'gmail',
    from: 'Facility Manager <fm@rhone-logistique.fr>',
    to: julien,
    date: '2026-10-28T17:20:00',
    subject: 'RFQ – Saint-Priest warehouse maintenance',
    body: 'Hello Julien, we need 24/7 call-out cover on the Saint-Priest platform, preventive maintenance of 40 HVAC/refrigeration units and a 200-hour technician pool. 3-year contract. Our current supplier is cheaper, please come back with your best price. Regards, Olivier Garnier',
  },
  {
    id: 'r-tilleuls',
    customerId: 'c-tilleuls',
    source: 'hubspot',
    from: 'HubSpot deal · Résidence Les Tilleuls (EHPAD)',
    to: ines,
    date: '2026-11-03T09:45:00',
    subject: 'Deal note – care home, heatwave plan',
    body: 'Care home with 92 residents. Regulatory heatwave plan requires guaranteed 24/7 call-out, 22 HVAC units maintained, 3 electrical inspections and an energy audit. Board will commit to 3 or 4 years if price drops meaningfully; group procurement benchmark is about 15% below list.',
  },
  {
    id: 'r-aquaforez',
    customerId: 'c-aquaforez',
    source: 'gmail',
    from: 'Régie Loire-Forez <regie.aquatique@loireforez.fr>',
    to: julien,
    date: '2026-11-10T13:30:00',
    subject: 'Devis maintenance – centre aquatique',
    body: 'Bonjour, merci de nous faire une offre pour la maintenance de 12 unités de traitement d’air, 160 heures de technicien et un audit énergétique, sur 2 ans. Une remise de 7 % nous permettrait de rester dans l’enveloppe votée. Cordialement, Sophie Lambert',
  },
  {
    id: 'r-bellecour',
    customerId: 'c-bellecour',
    source: 'hubspot',
    from: "HubSpot deal · Hôtel Bellecour Presqu'île",
    to: julien,
    date: '2026-11-16T15:10:00',
    subject: 'Deal note – boutique hotel, 3-year',
    body: '4-star boutique hotel, 20 HVAC units, 2 buildings to inspect, 40 technician hours for guest-room interventions. Owner values response time over price; small loyalty discount expected.',
  },
  {
    id: 'r-vercors',
    customerId: 'c-vercors',
    source: 'gmail',
    from: 'Operations <operations@vercors-biotech.fr>',
    to: ines,
    date: '2026-11-25T10:20:00',
    subject: 'Quote – lab HVAC and inspections',
    body: 'Hi Ines, could you price maintenance for 14 HVAC units, electrical inspection of our 2 lab buildings and an energy audit, one-year pilot? Thanks, Hugo Marchand',
  },
];

/* --------------------------------------------------------------- quotes */
const L = (...pairs: [PriceItemId, number][]): QuoteLine[] =>
  pairs.map(([priceItemId, quantity]) => ({ priceItemId, quantity }));

function V(
  version: number,
  by: PersonId,
  createdAt: string,
  lines: QuoteLine[],
  discountPercent: number,
  termYears: number,
  extra: Partial<Version> = {},
): Version {
  return {
    version,
    status: 'draft',
    lines,
    termYears,
    discountPercent,
    makerNotes: '',
    scopeSummary: '',
    discountRationale: '',
    createdBy: by,
    createdAt,
    lastEditedBy: by,
    lastEditedAt: createdAt,
    ...extra,
  };
}

const T = (by: PersonId, at: string) => ({ by, at });

export const seedQuotes: Quote[] = [
  {
    id: 'Q-2026-0104',
    customerId: 'c-inovallee',
    requestId: 'r-inovallee',
    ownerId: 'julien',
    createdAt: '2026-10-05T10:12:00',
    versions: [
      V(1, 'julien', '2026-10-05T10:12:00', L(['ecall', 1], ['hvac', 46], ['elec', 4], ['energy', 2]), 13, 3, {
        status: 'rejected',
        makerNotes: 'Match incumbent pricing to secure a 3-year renewal.',
        submitted: T('julien', '2026-10-06T09:30:00'),
        decision: { ...T('thomas', '2026-10-08T16:40:00'), outcome: 'rejected', reason: '13% is above what a single-campus contract supports. Rework within director authority.' },
      }),
      V(2, 'julien', '2026-10-09T08:50:00', L(['ecall', 1], ['hvac', 46], ['elec', 4], ['energy', 2]), 10, 3, {
        status: 'rejected',
        makerNotes: 'Brought down to the director limit.',
        directorAuth: T('ines', '2026-10-09T14:05:00'),
        submitted: T('julien', '2026-10-09T15:20:00'),
        decision: { ...T('thomas', '2026-10-12T11:15:00'), outcome: 'rejected', reason: '10% acceptable only with a 4-year term or added scope.' },
      }),
      V(3, 'julien', '2026-10-13T09:40:00', L(['ecall', 1], ['hvac', 46], ['elec', 4], ['energy', 2]), 9, 4, {
        status: 'approved',
        makerNotes: 'Term extended to 4 years per CFO feedback; discount 9%.',
        scopeSummary:
          'Kestrel Facilities will provide 24/7 emergency call-out cover for the Campus Inovallée central plant, preventive maintenance of 46 HVAC units, four electrical safety inspections per year and energy audits on two buildings, over a four-year term from January 2027.',
        discountRationale:
          'A 9% discount reflects the four-year commitment and campus-wide scope, keeps the price within director authority and is supported by the reduced mobilisation cost of a single multi-building site.',
        ai: { model: 'gpt-5-mini', generatedAt: '2026-10-13T10:05:00' },
        directorAuth: T('ines', '2026-10-13T15:00:00'),
        submitted: T('julien', '2026-10-14T09:05:00'),
        decision: { ...T('thomas', '2026-10-15T17:30:00'), outcome: 'approved' },
      }),
    ],
  },
  {
    id: 'Q-2026-0109',
    customerId: 'c-alpinea',
    requestId: 'r-alpinea',
    ownerId: 'julien',
    createdAt: '2026-10-09T11:00:00',
    versions: [
      V(1, 'julien', '2026-10-09T11:00:00', L(['hvac', 30], ['elec', 3], ['energy', 1]), 11, 1, {
        status: 'rejected',
        makerNotes: 'Customer budget is tight; requesting 11% to win the headquarters.',
        submitted: T('julien', '2026-10-12T10:00:00'),
        decision: { ...T('thomas', '2026-10-14T09:20:00'), outcome: 'rejected', reason: 'Over 10% on a one-year term is not justified. Requote at list or with a multi-year term.' },
      }),
    ],
  },
  {
    id: 'Q-2026-0113',
    customerId: 'c-bonlieu',
    requestId: 'r-bonlieu',
    ownerId: 'ines',
    createdAt: '2026-10-14T14:30:00',
    versions: [
      V(1, 'ines', '2026-10-14T14:30:00', L(['hvac', 16], ['elec', 2], ['tech', 60]), 2, 2, {
        status: 'approved',
        makerNotes: 'Public tender — rate card compliance weighted over price.',
        scopeSummary:
          'Kestrel Facilities will maintain 16 HVAC units, carry out two electrical safety inspections per year and provide a pool of 60 technician hours for ad-hoc works at Médiathèque Bonlieu over two years.',
        discountRationale: 'A 2% discount keeps the bid competitive on the price criterion while remaining within sales rep authority.',
        submitted: T('ines', '2026-10-15T09:10:00'),
        decision: { ...T('thomas', '2026-10-16T10:45:00'), outcome: 'approved' },
      }),
    ],
  },
  {
    id: 'Q-2026-0118',
    customerId: 'c-semnoz',
    requestId: 'r-semnoz',
    ownerId: 'ines',
    createdAt: '2026-10-20T09:00:00',
    versions: [
      V(1, 'ines', '2026-10-20T09:00:00', L(['hvac', 24], ['elec', 2], ['tech', 120]), 12, 3, {
        status: 'rejected',
        makerNotes: 'Customer expects a commercial gesture for a 3-year deal.',
        submitted: T('ines', '2026-10-20T16:00:00'),
        decision: { ...T('thomas', '2026-10-22T14:10:00'), outcome: 'rejected', reason: '12% for a hotel of this size breaks the price list floor. Stay within 5% or add multi-site scope.' },
      }),
      V(2, 'ines', '2026-10-23T10:15:00', L(['hvac', 24], ['elec', 2], ['tech', 120]), 5, 3, {
        status: 'approved',
        makerNotes: 'Reduced to 5% as instructed.',
        scopeSummary:
          'Kestrel Facilities will maintain the 24 air-conditioning units of Hôtel Le Semnoz, perform two electrical safety inspections per year and provide 120 technician hours annually, over three years.',
        discountRationale: 'A 5% loyalty discount on a three-year commitment, at the upper limit of sales rep authority.',
        submitted: T('ines', '2026-10-23T15:45:00'),
        decision: { ...T('thomas', '2026-10-26T09:30:00'), outcome: 'approved' },
      }),
    ],
  },
  {
    id: 'Q-2026-0121',
    customerId: 'c-jeanmoulin',
    requestId: 'r-jeanmoulin',
    ownerId: 'julien',
    createdAt: '2026-10-23T11:20:00',
    versions: [
      V(1, 'julien', '2026-10-23T11:20:00', L(['elec', 6], ['hvac', 18], ['energy', 1]), 5, 2, {
        status: 'approved',
        makerNotes: 'Municipal budget cycle; 5% within rep authority.',
        scopeSummary:
          'Kestrel Facilities will inspect the electrical installations of all six buildings of Groupe Scolaire Jean-Moulin each year, maintain 18 HVAC units and carry out one energy audit, over a two-year term.',
        discountRationale: 'A 5% discount supports the public budget cycle and stays within sales rep authority.',
        submitted: T('julien', '2026-10-26T10:00:00'),
        decision: { ...T('thomas', '2026-10-27T15:10:00'), outcome: 'approved' },
      }),
    ],
  },
  {
    id: 'Q-2026-0127',
    customerId: 'c-rhonelog',
    requestId: 'r-rhonelog',
    ownerId: 'julien',
    createdAt: '2026-10-30T09:30:00',
    versions: [
      V(1, 'julien', '2026-10-30T09:30:00', L(['ecall', 1], ['hvac', 40], ['tech', 200]), 11, 3, {
        status: 'rejected',
        makerNotes: 'Incumbent is cheaper; 11% to compete.',
        submitted: T('julien', '2026-11-02T10:00:00'),
        decision: { ...T('thomas', '2026-11-04T11:40:00'), outcome: 'rejected', reason: '11% needs a stronger volume case. Bring it inside director authority.' },
      }),
      V(2, 'julien', '2026-11-05T09:15:00', L(['ecall', 1], ['hvac', 40], ['tech', 200]), 8, 3, {
        status: 'submitted',
        makerNotes: 'Reduced to 8%; logistics platform with 40 units justifies volume pricing.',
        scopeSummary:
          'Kestrel Facilities will provide 24/7 emergency call-out cover for the Saint-Priest platform, preventive maintenance of 40 HVAC and refrigeration units and a pool of 200 technician hours per year, over three years.',
        discountRationale:
          'An 8% discount recognises the volume of units on a single platform and the three-year term, and sits within director authority.',
        directorAuth: T('ines', '2026-11-06T10:20:00'),
        submitted: T('julien', '2026-11-06T14:00:00'),
      }),
    ],
  },
  {
    id: 'Q-2026-0131',
    customerId: 'c-tilleuls',
    requestId: 'r-tilleuls',
    ownerId: 'ines',
    createdAt: '2026-11-04T10:00:00',
    versions: [
      V(1, 'ines', '2026-11-04T10:00:00', L(['ecall', 1], ['hvac', 22], ['elec', 3], ['energy', 1]), 16, 3, {
        status: 'rejected',
        makerNotes: 'Group procurement benchmark is about 15% below list.',
        submitted: T('ines', '2026-11-05T09:00:00'),
        decision: { ...T('thomas', '2026-11-09T10:30:00'), outcome: 'rejected', reason: '16% is not supportable. Resubmit at 14% or below with a longer term.' },
      }),
      V(2, 'ines', '2026-11-10T09:20:00', L(['ecall', 1], ['hvac', 22], ['elec', 3], ['energy', 1]), 14, 4, {
        status: 'submitted',
        makerNotes: 'Four-year term agreed by the board in exchange for 14%.',
        scopeSummary:
          'Kestrel Facilities will provide guaranteed 24/7 emergency call-out cover for Résidence Les Tilleuls, preventive maintenance of 22 HVAC units, three electrical safety inspections per year and an energy audit, over a four-year term supporting the regulatory heatwave plan.',
        discountRationale:
          'A 14% discount is requested in exchange for a four-year commitment from a care-home group whose procurement benchmark sits around 15% below list. It exceeds the 10% director limit and requires explicit CFO authorisation.',
        ai: { model: 'gpt-5-mini', generatedAt: '2026-11-10T09:35:00' },
        submitted: T('ines', '2026-11-12T11:00:00'),
      }),
    ],
  },
  {
    id: 'Q-2026-0136',
    customerId: 'c-aquaforez',
    requestId: 'r-aquaforez',
    ownerId: 'julien',
    createdAt: '2026-11-12T15:30:00',
    versions: [
      V(1, 'julien', '2026-11-12T15:30:00', L(['hvac', 12], ['tech', 160], ['energy', 1]), 7, 2, {
        makerNotes: 'Customer asks for 7% to stay within the voted budget envelope.',
        lastEditedAt: '2026-11-20T10:10:00',
      }),
    ],
  },
  {
    id: 'Q-2026-0139',
    customerId: 'c-bellecour',
    requestId: 'r-bellecour',
    ownerId: 'julien',
    createdAt: '2026-11-18T10:00:00',
    versions: [
      V(1, 'julien', '2026-11-18T10:00:00', L(['hvac', 20], ['elec', 2], ['tech', 40]), 4, 3, {
        status: 'submitted',
        makerNotes: 'Loyalty discount, within rep authority.',
        scopeSummary:
          "Kestrel Facilities will maintain 20 HVAC units at Hôtel Bellecour Presqu'île, inspect the electrical installations of its two buildings each year and provide 40 technician hours for guest-room interventions, over three years.",
        discountRationale: 'A 4% loyalty discount on a three-year term, within sales rep authority.',
        submitted: T('julien', '2026-11-23T09:40:00'),
      }),
    ],
  },
  {
    id: 'Q-2026-0142',
    customerId: 'c-serenval',
    requestId: 'r-serenval',
    ownerId: 'julien',
    createdAt: '2026-11-25T14:20:00',
    versions: [
      V(1, 'julien', '2026-11-25T14:20:00', L(['ecall', 2], ['hvac', 60], ['elec', 4]), 12, 3, {
        makerNotes: 'Customer expects at least 12% discount (purchasing email of 24 Nov). Two sites, 3-year contract.',
      }),
    ],
  },
  {
    id: 'Q-2026-0144',
    customerId: 'c-vercors',
    requestId: 'r-vercors',
    ownerId: 'ines',
    createdAt: '2026-11-26T11:00:00',
    versions: [
      V(1, 'ines', '2026-11-26T11:00:00', L(['hvac', 14], ['elec', 2], ['energy', 1]), 3, 1, {
        makerNotes: 'One-year pilot; small discount to open the account.',
      }),
    ],
  },
];

/* ---------------------------------------------------------- audit seed */
function seedNet(v: Version): number {
  const list = v.lines.reduce((s, l) => s + l.quantity * (priceList.find((p) => p.id === l.priceItemId)?.unitPrice ?? 0), 0);
  return list - (list * v.discountPercent) / 100;
}

function buildSeedAudit(): AuditEntry[] {
  const out: Omit<AuditEntry, 'id'>[] = [];
  const role = (id: PersonId) => personById(id).role;
  for (const q of seedQuotes) {
    const cust = customerById(q.customerId)?.name ?? '';
    for (const v of q.versions) {
      const record = `${q.id} v${v.version} · ${cust}`;
      out.push({
        at: v.createdAt,
        personId: v.createdBy,
        role: role(v.createdBy),
        action: v.version === 1 ? 'create' : 'newVersion',
        record,
        changes: [
          { field: 'status', before: null, after: 'draft' },
          { field: 'discount', before: v.version === 1 ? null : q.versions[v.version - 2].discountPercent, after: v.discountPercent },
          { field: 'term', before: v.version === 1 ? null : q.versions[v.version - 2].termYears, after: v.termYears },
          { field: 'annualNet', before: v.version === 1 ? null : Math.round(seedNet(q.versions[v.version - 2])), after: Math.round(seedNet(v)) },
        ],
      });
      if (v.ai) out.push({ at: v.ai.generatedAt, personId: v.createdBy, role: role(v.createdBy), action: 'aiDraft', record, changes: [{ field: 'model', after: v.ai.model }] });
      if (v.lastEditedAt !== v.createdAt)
        out.push({ at: v.lastEditedAt, personId: v.lastEditedBy, role: role(v.lastEditedBy), action: 'edit', record, changes: [{ field: 'quantities', before: 'tech × 120', after: 'tech × 160' }] });
      if (v.directorAuth)
        out.push({ at: v.directorAuth.at, personId: v.directorAuth.by, role: role(v.directorAuth.by), action: 'directorAuth', record, changes: [{ field: 'directorAuth', before: 'none', after: 'recorded' }, { field: 'discount', after: v.discountPercent }] });
      if (v.submitted)
        out.push({ at: v.submitted.at, personId: v.submitted.by, role: role(v.submitted.by), action: 'submit', record, changes: [{ field: 'status', before: 'draft', after: 'submitted' }] });
      if (v.cfoDiscountAuth)
        out.push({ at: v.cfoDiscountAuth.at, personId: v.cfoDiscountAuth.by, role: 'cfo', action: 'cfoDiscountAuth', record, changes: [{ field: 'cfoDiscountAuth', before: 'none', after: 'recorded' }, { field: 'discount', after: v.cfoDiscountAuth.percent }] });
      if (v.decision)
        out.push({
          at: v.decision.at,
          personId: v.decision.by,
          role: 'cfo',
          action: v.decision.outcome === 'approved' ? 'approve' : 'reject',
          record,
          changes: [
            { field: 'status', before: 'submitted', after: v.decision.outcome },
            ...(v.decision.reason ? [{ field: 'reason' as const, after: v.decision.reason }] : []),
          ],
        });
    }
  }
  out.push(
    { at: '2026-10-01T07:30:00', personId: 'thomas', role: 'cfo', action: 'integrationRefresh', record: 'Xero', changes: [{ field: 'integrationStatus', before: 'syncing', after: 'connected' }, { field: 'entries', after: 6 }] },
    { at: '2026-11-02T08:10:00', personId: 'julien', role: 'sales', action: 'integrationRefresh', record: 'HubSpot', changes: [{ field: 'integrationStatus', before: 'connected', after: 'connected' }, { field: 'entries', after: 6 }] },
    { at: '2026-11-20T09:00:00', personId: 'paul', role: 'audit', action: 'exportAudit', record: 'Audit trail', changes: [{ field: 'entries', after: 38 }] },
    { at: '2026-11-24T09:16:00', personId: 'ines', role: 'director', action: 'integrationRefresh', record: 'Gmail', changes: [{ field: 'integrationStatus', before: 'connected', after: 'syncing' }, { field: 'entries', after: 4 }] },
  );
  out.sort((a, b) => a.at.localeCompare(b.at));
  return out.map((e, i) => ({ ...e, id: `a-${String(i + 1).padStart(4, '0')}` }));
}

export const seedAudit: AuditEntry[] = buildSeedAudit();

/* -------------------------------------------------------- integrations */
const countApproved = seedQuotes.filter((q) => q.versions.some((v) => v.status === 'approved')).length;
const countAi = seedQuotes.reduce((s, q) => s + q.versions.filter((v) => v.ai).length, 0);

export const seedIntegrations: Integration[] = [
  { id: 'xero', name: 'Xero', status: 'connected', lastSync: '2026-11-27T07:30:00', records: priceList.length + 1 },
  { id: 'hubspot', name: 'HubSpot', status: 'connected', lastSync: '2026-11-27T08:05:00', records: customerRequests.filter((r) => r.source === 'hubspot').length },
  { id: 'gmail', name: 'Gmail', status: 'syncing', lastSync: '2026-11-27T08:42:00', records: customerRequests.filter((r) => r.source === 'gmail').length },
  { id: 'docusign', name: 'DocuSign', status: 'warning', lastSync: '2026-11-26T18:15:00', records: countApproved },
  { id: 'ai', name: 'Replit AI', status: 'connected', lastSync: '2026-11-26T16:50:00', records: countAi },
];

/* ------------------------------------------------------- notifications */
export const seedNotifications: AppNotification[] = [
  { id: 'n-5', at: '2026-11-26T08:00:00', kind: 'docusign', params: { record: 'Q-2026-0118 v2 · Hôtel Le Semnoz' }, href: '/admin' },
  { id: 'n-4', at: '2026-11-24T09:16:00', kind: 'request', params: { customer: 'Clinique Serenval' }, href: '/quotes?open=Q-2026-0142&tab=request' },
  { id: 'n-3', at: '2026-11-23T09:40:00', kind: 'submitted', params: { record: "Q-2026-0139 v1 · Hôtel Bellecour Presqu'île", percent: '4' }, href: '/approvals' },
  { id: 'n-2', at: '2026-11-12T11:00:00', kind: 'submitted', params: { record: 'Q-2026-0131 v2 · Résidence Les Tilleuls', percent: '14' }, href: '/approvals' },
  { id: 'n-1', at: '2026-11-06T10:20:00', kind: 'directorAuth', params: { record: 'Q-2026-0127 v2 · Rhône Logistique Saint-Priest' }, href: '/quotes?open=Q-2026-0127&tab=versions' },
];

export const seedMeta = { appToday: brand.appToday };

import type { AppState, AuditEntry, Bi, Department, Person, RebuildRequest, SheetIssue, SheetUsage, Spreadsheet } from './types';

/** App clock: Friday 27 November 2026. */
export const TODAY = '2026-11-27';
/** Errors are counted over the last 90 days (from this date, inclusive). */
export const ERRORS_WINDOW_START = '2026-08-29';
export const DEFAULT_THRESHOLD = 70;

export const PEOPLE: Person[] = [
  { id: 'sofia', firstName: 'Sofia', lastName: 'Rinaldi', role: 'it_director' },
  { id: 'camille', firstName: 'Camille', lastName: 'Roux', role: 'pm' },
  { id: 'hugo', firstName: 'Hugo', lastName: 'Lefebvre', role: 'planner' },
  { id: 'paul', firstName: 'Paul', lastName: 'Girard', role: 'audit' },
];
export const DEFAULT_PERSON_ID = 'camille';

/** Staff who can be named as spreadsheet owner, backup owner or data owner (from Microsoft Entra ID). */
export const STAFF = [
  'Bastien Henry',
  'Camille Roux',
  'Chloe Perrin',
  'Elodie Fabre',
  'Hugo Lefebvre',
  'Karim Benali',
  'Lucie Mercier',
  'Marc Dubois',
  'Nadia Haddad',
  'Pauline Leroy',
  'Romain Gauthier',
  'Sophie Garnier',
  'Yanis Roussel',
];

const b = (en: string, fr: string): Bi => ({ en, fr });
let issueSeq = 0;
const iss = (date: string, en: string, fr: string, impactEn: string, impactFr: string): SheetIssue => ({
  id: `ISS-${String(++issueSeq).padStart(3, '0')}`,
  date,
  description: b(en, fr),
  impact: b(impactEn, impactFr),
});
const use = (team: string, frequency: SheetUsage['frequency'], users: number): SheetUsage => ({ team, frequency, users });

type Base = Omit<Spreadsheet, 'liveApp' | 'notes' | 'macros'> & Partial<Pick<Spreadsheet, 'liveApp' | 'notes' | 'macros'>>;
const sheet = (s: Base): Spreadsheet => ({ notes: null, macros: [], liveApp: null, ...s });
const sp = (dept: Department, file: string) => `SharePoint · ${dept === 'field_ops' ? 'Operations' : dept === 'finance' ? 'Finance' : dept === 'hr' ? 'People' : 'Shared'} / ${file}`;

function sheets(): Spreadsheet[] {
  issueSeq = 0;
  return [
    sheet({
      id: 'SS-01', name: 'Technician rota 2026.xlsm', department: 'field_ops', owner: 'Hugo Lefebvre', backupOwner: null, users: 38, macroKind: 'macros', errors90d: 4, criticality: 'customer_visits', hours: 32, status: 'submitted',
      location: sp('field_ops', 'Planning/Technician rota 2026.xlsm'),
      tabs: ['Rota', 'Leave', 'Skills', 'Sites'],
      columns: ['technician', 'skill', 'site', 'date', 'shift', 'visit_ref'],
      macros: [
        { name: 'CopyWeek', purpose: b("Copies last week's rota", 'Copie le planning de la semaine précédente') },
        { name: 'Clash', purpose: b('Colours double bookings', 'Colore les doubles réservations') },
      ],
      notes: b('The rota is emailed as a PDF every Friday.', 'Le planning est envoyé en PDF par e-mail chaque vendredi.'),
      issues: [
        iss('2026-09-07', 'CopyWeek copied the wrong week after a bank holiday', 'CopyWeek a copié la mauvaise semaine après un jour férié', '11 technicians double-booked on Monday; fixed by hand by 10:00', '11 techniciens réservés deux fois le lundi ; corrigé à la main avant 10 h'),
        iss('2026-10-12', 'Owner on leave 12–16 Oct 2026: the rota was not updated', 'Responsable en congé du 12 au 16 oct. 2026 : le planning n’a pas été mis à jour', '37 visits rescheduled by phone and 6 missed', '37 visites replanifiées par téléphone et 6 manquées'),
        iss('2026-10-27', 'Clash macro stopped colouring after an Excel update', 'La macro Clash ne colore plus après une mise à jour d’Excel', '3 double bookings reached customers', '3 doubles réservations ont touché des clients'),
        iss('2026-11-16', 'Annecy technician missing from the Sites tab', 'Technicien d’Annecy absent de l’onglet Sites', '2 visits started late', '2 visites ont commencé en retard'),
      ],
      usage: [use('Field technicians', 'daily', 30), use('Planning office', 'daily', 5), use('Site supervisors', 'weekly', 3)],
    }),
    sheet({
      id: 'SS-02', name: 'Subcontractor invoice tracker.xlsm', department: 'finance', owner: 'Lucie Mercier', backupOwner: null, users: 6, macroKind: 'macros', errors90d: 3, criticality: 'supplier_payments', hours: 28, status: 'approved_for_build',
      location: sp('finance', 'Payables/Subcontractor invoice tracker.xlsm'),
      tabs: ['Invoices', 'PO match', 'Paid'],
      columns: ['supplier', 'invoice_no', 'po_no', 'amount_eur', 'approver', 'due_date'],
      macros: [{ name: 'Match', purpose: b('Looks up PO numbers in a weekly ERP export', 'Recherche les numéros de commande dans un export ERP hebdomadaire') }],
      issues: [
        iss('2026-09-15', 'Weekly ERP export missing; Match flagged 23 invoices as unmatched', 'Export ERP hebdomadaire manquant ; Match a signalé 23 factures sans commande', 'Payments to 9 subcontractors delayed by one week', 'Paiements de 9 sous-traitants retardés d’une semaine'),
        iss('2026-10-20', 'One invoice paid twice', 'Une facture payée deux fois', 'EUR 4,800 paid twice, recovered', '4 800 EUR payés deux fois, récupérés'),
        iss('2026-11-10', 'PO number typed with a transposed digit', 'Numéro de commande saisi avec deux chiffres inversés', 'Invoice routed to the wrong approver; paid 6 days late', 'Facture envoyée au mauvais approbateur ; payée avec 6 jours de retard'),
      ],
      usage: [use('Accounts payable', 'daily', 4), use('Finance controllers', 'weekly', 2)],
    }),
    sheet({
      id: 'SS-03', name: 'Statutory inspections register.xlsx', department: 'compliance', owner: 'Sophie Garnier', backupOwner: null, users: 22, macroKind: 'linked', errors90d: 2, criticality: 'legal_inspections', hours: 22, status: 'request_drafted',
      location: sp('compliance', 'Compliance/Statutory inspections register.xlsx'),
      tabs: ['Lyon', 'Grenoble', 'Annecy', 'Saint-Etienne', 'Summary'],
      columns: ['asset', 'inspection_type', 'last_done', 'due_date', 'contractor', 'certificate_link'],
      notes: b(
        'One tab per site plus a linked Summary. Inspection types: fire alarm, lift, gas, electrical.',
        'Un onglet par site et un onglet Summary lié. Types d’inspection : alarme incendie, ascenseur, gaz, électricité.',
      ),
      issues: [
        iss('2026-09-21', 'Lift inspection at Grenoble found overdue', 'Inspection d’ascenseur à Grenoble découverte en retard', 'Overdue by 9 days', 'En retard de 9 jours'),
        iss('2026-11-03', 'Summary link broke after the Annecy tab was renamed', 'Le lien Summary a cassé après le renommage de l’onglet Annecy', '14 assets showed no due date for 5 days', '14 équipements sans date d’échéance pendant 5 jours'),
      ],
      usage: [use('Site managers', 'weekly', 16), use('Compliance team', 'daily', 4), use('Contractor coordinators', 'monthly', 2)],
    }),
    sheet({
      id: 'SS-04', name: 'Contract renewal calendar.xlsx', department: 'sales', owner: 'Romain Gauthier', backupOwner: null, users: 14, macroKind: 'none', errors90d: 3, criticality: 'customer_contracts', hours: 14, status: 'inventoried',
      location: sp('sales', 'Sales/Contract renewal calendar.xlsx'),
      tabs: ['Contracts', 'Renewals 2027', 'Lost'],
      columns: ['customer', 'contract_ref', 'site', 'start_date', 'end_date', 'notice_days', 'annual_value_eur', 'account_manager'],
      issues: [
        iss('2026-09-01', 'Renewal notice date missed for a maintenance contract', 'Date de préavis manquée pour un contrat de maintenance', 'Contract rolled over at the old price for 12 months', 'Contrat reconduit à l’ancien prix pour 12 mois'),
        iss('2026-10-05', 'Two contracts entered twice with different end dates', 'Deux contrats saisis deux fois avec des dates de fin différentes', 'Account managers called the same customers twice', 'Les chargés de compte ont appelé deux fois les mêmes clients'),
        iss('2026-11-12', 'End date typed as 2027 instead of 2026', 'Date de fin saisie en 2027 au lieu de 2026', 'Renewal call made 30 days late', 'Appel de renouvellement passé avec 30 jours de retard'),
      ],
      usage: [use('Account managers', 'weekly', 11), use('Sales leadership', 'monthly', 3)],
    }),
    sheet({
      id: 'SS-05', name: 'Overtime and on-call claims.xlsm', department: 'hr', owner: 'Elodie Fabre', backupOwner: null, users: 9, macroKind: 'macros', errors90d: 5, criticality: 'payroll', hours: 20, status: 'inventoried',
      location: sp('hr', 'Payroll/Overtime and on-call claims.xlsm'),
      tabs: ['Claims', 'Rates', 'Payroll export'],
      columns: ['employee_id', 'name', 'date', 'hours', 'claim_type', 'rate', 'approver', 'payroll_month'],
      macros: [
        { name: 'BuildExport', purpose: b('Builds the monthly payroll export file', 'Génère le fichier d’export de paie mensuel') },
        { name: 'RateCheck', purpose: b('Flags claims above the agreed rate', 'Signale les demandes au-dessus du taux convenu') },
      ],
      issues: [
        iss('2026-09-03', 'Sunday on-call rate not updated after the new agreement', 'Taux d’astreinte du dimanche non mis à jour après le nouvel accord', '14 technicians underpaid; corrected next month', '14 techniciens sous-payés ; corrigé le mois suivant'),
        iss('2026-09-30', 'BuildExport skipped rows below a blank line', 'BuildExport a ignoré les lignes sous une ligne vide', '6 claims missing from September payroll', '6 demandes absentes de la paie de septembre'),
        iss('2026-10-02', 'Same claim entered by employee and team leader', 'Même demande saisie par le salarié et le chef d’équipe', 'One claim paid twice', 'Une demande payée deux fois'),
        iss('2026-10-29', 'Claims approved by a team leader on leave', 'Demandes approuvées par un chef d’équipe en congé', '3 claims approved without a valid approver', '3 demandes approuvées sans approbateur valide'),
        iss('2026-11-20', 'Hours typed as 75 instead of 7.5', 'Heures saisies 75 au lieu de 7,5', 'Caught by payroll the day before cut-off', 'Détecté par la paie la veille de la clôture'),
      ],
      usage: [use('Payroll team', 'daily', 3), use('Team leaders', 'weekly', 6)],
    }),
    sheet({
      id: 'SS-06', name: 'Customer complaints log.xlsx', department: 'customer_service', owner: 'Nadia Haddad', backupOwner: null, users: 16, macroKind: 'none', errors90d: 1, criticality: null, hours: 18, status: 'inventoried',
      location: sp('customer_service', 'Customer Service/Customer complaints log.xlsx'),
      tabs: ['Log', 'Categories'],
      columns: ['date_received', 'customer', 'site', 'category', 'description', 'owner', 'status', 'closed_date'],
      issues: [iss('2026-10-14', 'Two complaints closed without a reply to the customer', 'Deux réclamations clôturées sans réponse au client', 'Both customers escalated to their account manager', 'Les deux clients ont escaladé auprès de leur chargé de compte')],
      usage: [use('Customer service agents', 'daily', 12), use('Quality team', 'weekly', 4)],
    }),
    sheet({
      id: 'SS-07', name: 'Training certificates.xlsx', department: 'hr', owner: 'Elodie Fabre', backupOwner: null, users: 5, macroKind: 'none', errors90d: 0, criticality: 'staff_certification', hours: 10, status: 'inventoried',
      location: sp('hr', 'Training/Training certificates.xlsx'),
      tabs: ['Certificates', 'Expiring'],
      columns: ['employee', 'certificate', 'issued', 'expiry', 'provider', 'scan_link'],
      issues: [],
      usage: [use('HR team', 'weekly', 3), use('Health & Safety', 'monthly', 2)],
    }),
    sheet({
      id: 'SS-08', name: 'Supplier price list.xlsm', department: 'procurement', owner: 'Pauline Leroy', backupOwner: 'Marc Dubois', users: 12, macroKind: 'macros', errors90d: 3, criticality: null, hours: 14, status: 'inventoried',
      location: sp('procurement', 'Procurement/Supplier price list.xlsm'),
      tabs: ['Prices', 'Suppliers', 'History'],
      columns: ['supplier', 'part_no', 'description', 'unit_price_eur', 'valid_from', 'valid_to'],
      macros: [{ name: 'Refresh', purpose: b('Imports supplier price CSV files', 'Importe les fichiers CSV de prix fournisseurs') }],
      issues: [
        iss('2026-09-10', 'Expired prices still used for a filter supplier', 'Prix expirés encore utilisés pour un fournisseur de filtres', '5 orders placed at the old price', '5 commandes passées à l’ancien prix'),
        iss('2026-10-08', 'Refresh imported the VAT-inclusive column', 'Refresh a importé la colonne TTC', 'Prices overstated by 20% for two days', 'Prix surévalués de 20 % pendant deux jours'),
        iss('2026-11-05', 'New supplier added without a part number', 'Nouveau fournisseur ajouté sans référence', '3 parts could not be ordered for a week', '3 pièces impossibles à commander pendant une semaine'),
      ],
      usage: [use('Buyers', 'daily', 7), use('Technician leads', 'weekly', 5)],
    }),
    sheet({
      id: 'SS-09', name: 'Monthly KPI pack.xlsx', department: 'finance', owner: 'Karim Benali', backupOwner: 'Lucie Mercier', users: 7, macroKind: 'linked', errors90d: 2, criticality: 'board_reporting', hours: 24, status: 'inventoried',
      location: sp('finance', 'Reporting/Monthly KPI pack.xlsx'),
      tabs: ['Summary', 'Revenue', 'Costs', 'Headcount'],
      columns: ['kpi', 'month', 'site', 'actual', 'budget', 'variance'],
      notes: b('Revenue, Costs and Headcount pull from four linked finance workbooks.', 'Les onglets Revenue, Costs et Headcount lisent quatre classeurs financiers liés.'),
      issues: [
        iss('2026-09-08', 'Revenue link pointed to last year’s workbook', 'Le lien Revenue pointait vers le classeur de l’an dernier', 'August revenue shown as zero in the draft board pack', 'Chiffre d’affaires d’août affiché à zéro dans le projet de dossier du conseil'),
        iss('2026-10-07', 'Headcount double counted for Saint-Etienne', 'Effectif compté deux fois pour Saint-Etienne', 'Cost per head understated; pack reissued', 'Coût par personne sous-évalué ; dossier réédité'),
      ],
      usage: [use('Finance team', 'monthly', 4), use('Executive committee', 'monthly', 3)],
    }),
    sheet({
      id: 'SS-10', name: 'Meeting room and van bookings.xlsx', department: 'office_admin', owner: 'Chloe Perrin', backupOwner: 'Nadia Haddad', users: 30, macroKind: 'none', errors90d: 1, criticality: null, hours: 8, status: 'inventoried',
      location: sp('office_admin', 'Office/Meeting room and van bookings.xlsx'),
      tabs: ['Rooms', 'Vans'],
      columns: ['resource', 'date', 'start', 'end', 'booked_by', 'purpose'],
      issues: [iss('2026-11-04', 'Same van booked by two teams', 'Même camionnette réservée par deux équipes', 'One team hired a van for the day', 'Une équipe a loué une camionnette pour la journée')],
      usage: [use('Office staff', 'daily', 24), use('Field supervisors', 'weekly', 6)],
    }),
    sheet({
      id: 'SS-11', name: 'Key safe register.xlsx', department: 'field_ops', owner: 'Hugo Lefebvre', backupOwner: 'Marc Dubois', users: 8, macroKind: 'none', errors90d: 0, criticality: 'site_access', hours: 4, status: 'inventoried',
      location: sp('field_ops', 'Operations/Key safe register.xlsx'),
      tabs: ['Keys', 'Movements'],
      columns: ['site', 'key_no', 'safe_code_ref', 'issued_to', 'issued_at', 'returned_at'],
      issues: [],
      usage: [use('Site supervisors', 'daily', 8)],
    }),
    sheet({
      id: 'SS-12', name: 'PPE issue log.xlsm', department: 'hse', owner: 'Bastien Henry', backupOwner: 'Elodie Fabre', users: 9, macroKind: 'macros', errors90d: 1, criticality: null, hours: 6, status: 'inventoried',
      location: sp('hse', 'Health and Safety/PPE issue log.xlsm'),
      tabs: ['Issues', 'Stock'],
      columns: ['employee', 'item', 'size', 'quantity', 'date', 'signature_ref'],
      macros: [{ name: 'Reorder', purpose: b('Drafts a reorder when stock falls below minimum', 'Prépare une commande quand le stock passe sous le minimum') }],
      issues: [iss('2026-10-21', 'Reorder macro ordered the wrong glove size', 'La macro Reorder a commandé la mauvaise taille de gants', 'Technicians at Grenoble waited 4 days for gloves', 'Les techniciens de Grenoble ont attendu leurs gants 4 jours')],
      usage: [use('Stores', 'daily', 7), use('Health & Safety', 'weekly', 2)],
    }),
    // Retired by the October pilot: kept in the inventory as Live as app, excluded from in-use counts.
    sheet({
      id: 'SS-13', name: 'Spare parts stock.xlsm', department: 'field_ops', owner: 'Marc Dubois', backupOwner: 'Pauline Leroy', users: 24, macroKind: 'macros', errors90d: 4, criticality: 'stock_replenishment', hours: 18, status: 'live',
      location: sp('field_ops', 'Stores/Spare parts stock.xlsm (read-only archive)'),
      tabs: ['Stock', 'Orders'],
      columns: ['part_no', 'description', 'bin', 'qty', 'min_qty'],
      macros: [{ name: 'Reorder', purpose: b('Drafts purchase orders below minimum stock', 'Prépare les commandes sous le stock minimum') }],
      issues: [
        iss('2026-07-08', 'Stock count not saved after a crash', 'Inventaire non enregistré après un plantage', 'Two days of movements re-entered', 'Deux jours de mouvements ressaisis'),
        iss('2026-08-03', 'Reorder ran twice', 'Reorder exécutée deux fois', 'Duplicate order for 40 filters', 'Commande en double de 40 filtres'),
        iss('2026-09-02', 'Bin numbers overwritten by a sort', 'Numéros d’emplacement écrasés par un tri', 'Parts hard to find for a week', 'Pièces difficiles à trouver pendant une semaine'),
        iss('2026-09-24', 'Negative stock not flagged', 'Stock négatif non signalé', 'Urgent repair waited for a part', 'Une réparation urgente a attendu une pièce'),
      ],
      usage: [use('Stores and technicians', 'daily', 24)],
      liveApp: { appName: 'Parts Stock', owner: 'Marc Dubois', liveDate: '2026-10-12', users: 24, hoursBefore: 18, hoursAfter: 4, errorsBefore: 4, errorsSince: 0, measurements: [{ month: '2026-10', hours: 4 }, { month: '2026-11', hours: 4 }] },
    }),
    sheet({
      id: 'SS-14', name: 'Vehicle fleet mileage.xlsx', department: 'field_ops', owner: 'Yanis Roussel', backupOwner: 'Marc Dubois', users: 41, macroKind: 'none', errors90d: 3, criticality: 'vehicle_compliance', hours: 14, status: 'live',
      location: sp('field_ops', 'Fleet/Vehicle fleet mileage.xlsx (read-only archive)'),
      tabs: ['Mileage', 'Vehicles'],
      columns: ['plate', 'driver', 'date', 'odometer_km', 'fuel_l'],
      issues: [
        iss('2026-09-05', 'Odometer readings typed in miles', 'Relevés kilométriques saisis en miles', 'Two vans missed their service interval', 'Deux camionnettes ont dépassé leur intervalle d’entretien'),
        iss('2026-10-01', 'Driver column overwritten by a paste', 'Colonne conducteur écrasée par un collage', 'Fuel claims reconciled by hand', 'Notes de carburant rapprochées à la main'),
        iss('2026-10-22', 'Vehicle sold but still listed', 'Véhicule vendu encore listé', 'Insurance renewed for a vehicle no longer owned', 'Assurance renouvelée pour un véhicule vendu'),
      ],
      usage: [use('Drivers', 'weekly', 41)],
      liveApp: { appName: 'Fleet Log', owner: 'Yanis Roussel', liveDate: '2026-11-09', users: 41, hoursBefore: 14, hoursAfter: 3, errorsBefore: 3, errorsSince: 0, measurements: [{ month: '2026-11', hours: 3 }] },
    }),
  ];
}

function requests(): RebuildRequest[] {
  return [
    {
      id: 'RB-01', sheetId: 'SS-01', appName: 'Rota Planner', status: 'submitted',
      spec: {
        purpose:
          'Rota Planner replaces Technician rota 2026.xlsm so the weekly rota for 38 users no longer depends on one person. Planners build the week from skills, leave and site needs, clashes are blocked before publishing, and technicians see their visits without waiting for the Friday PDF.',
        pages: [
          { name: 'Week planner', description: 'Drag technicians onto site visits by date and shift; replaces the CopyWeek macro with "Start from last week".' },
          { name: 'Clashes and gaps', description: 'Lists double bookings, missing skills and uncovered visits before the rota can be published; replaces the Clash macro.' },
          { name: 'Leave and skills', description: 'Maintains technician leave and skills that the planner checks automatically.' },
          { name: 'My visits', description: 'Read-only view for technicians and site supervisors, updated as soon as the rota is published.' },
        ],
        roles: [
          { name: 'Planner (data owner: Hugo Lefebvre)', description: 'Builds and edits the weekly rota and resolves clashes.' },
          { name: 'Backup planner (Marc Dubois)', description: 'Same rights as the planner; covers leave and absences.' },
          { name: 'Field operations manager', description: 'Publishes the rota after checking clashes and gaps.' },
          { name: 'Technician / site supervisor', description: 'Views own visits; cannot edit.' },
        ],
        dataFields: [
          { name: 'technician', description: 'Person from Entra ID; required' },
          { name: 'skill', description: 'From the skills list; must match the visit' },
          { name: 'site', description: 'Lyon, Grenoble, Annecy or Saint-Etienne' },
          { name: 'date', description: 'Date; cannot fall on recorded leave' },
          { name: 'shift', description: 'Early, day or late' },
          { name: 'visit_ref', description: 'Unique visit reference; one technician per visit' },
        ],
        approvalStep: 'The planner prepares the week; the field operations manager publishes it. Whoever edited the rota last cannot publish it.',
        retirementChecks: [
          'Four weeks run in parallel with the spreadsheet with no unexplained differences',
          'Marc Dubois has built and published one full week alone',
          'No double booking reaches a customer during the parallel run',
          'Spreadsheet set to read-only and archived in SharePoint',
        ],
        language: 'en', aiModel: 'gpt-5.4-mini', aiDraftedAt: '2026-11-24T14:12:00', editedBy: 'hugo', editedAt: '2026-11-25T15:40:00',
      },
      dataOwner: 'Hugo Lefebvre', backupOwner: 'Marc Dubois', hoursBefore: 32, hoursTarget: 8, errorsBefore: 4, errorsTarget: 0, plannedLive: '2027-01-29',
      createdBy: 'hugo', createdAt: '2026-11-23T09:20:00', lastEditedBy: 'hugo', lastEditedAt: '2026-11-25T15:40:00',
      submittedBy: 'hugo', submittedAt: '2026-11-25T16:20:00', decidedBy: null, decidedAt: null, rejectionReason: null, liveDate: null,
      history: [
        { at: '2026-11-23T09:20:00', by: 'hugo', action: 'create', to: 'draft' },
        { at: '2026-11-24T14:12:00', by: 'hugo', action: 'ai_draft' },
        { at: '2026-11-25T15:40:00', by: 'hugo', action: 'edit' },
        { at: '2026-11-25T16:20:00', by: 'hugo', action: 'submit', from: 'draft', to: 'submitted' },
      ],
    },
    {
      id: 'RB-02', sheetId: 'SS-02', appName: 'Subcontractor Invoices', status: 'approved',
      spec: {
        purpose:
          'Subcontractor Invoices replaces Subcontractor invoice tracker.xlsm so supplier payments no longer rely on one owner and a weekly export. Every invoice is matched to a purchase order before approval, and duplicates are blocked at entry.',
        pages: [
          { name: 'Invoice inbox', description: 'Enter or import invoices; duplicate supplier and invoice numbers are rejected.' },
          { name: 'PO match', description: 'Matches each invoice to its PO from the ERP every night; replaces the Match macro.' },
          { name: 'Approvals', description: 'Routes matched invoices to the named approver with due dates.' },
          { name: 'Paid', description: 'Payment history and export for the finance controllers.' },
        ],
        roles: [
          { name: 'Accounts payable (data owner: Lucie Mercier)', description: 'Enters invoices and resolves mismatches.' },
          { name: 'Backup owner (Karim Benali)', description: 'Same rights as the data owner during absences.' },
          { name: 'Approver', description: 'Approves matched invoices; cannot approve invoices they entered.' },
          { name: 'Finance controller', description: 'Reads all invoices and exports payments.' },
        ],
        dataFields: [
          { name: 'supplier', description: 'From the supplier master; required' },
          { name: 'invoice_no', description: 'Unique per supplier' },
          { name: 'po_no', description: 'Must exist in the ERP' },
          { name: 'amount_eur', description: 'Positive amount; must match the PO within 2%' },
          { name: 'approver', description: 'Person from Entra ID' },
          { name: 'due_date', description: 'Date; drives the approval queue order' },
        ],
        approvalStep: 'Accounts payable enters and matches; the named approver approves payment. The person who entered an invoice cannot approve it.',
        retirementChecks: [
          'All open invoices migrated and reconciled to the ledger',
          'One full payment run completed in parallel without differences',
          'Duplicate invoice check proven against the October 2026 double payment',
          'Karim Benali has run a payment week alone',
          'Spreadsheet set to read-only and archived',
        ],
        language: 'en', aiModel: null, aiDraftedAt: null, editedBy: 'camille', editedAt: '2026-11-18T10:05:00',
      },
      dataOwner: 'Lucie Mercier', backupOwner: 'Karim Benali', hoursBefore: 28, hoursTarget: 7, errorsBefore: 3, errorsTarget: 0, plannedLive: '2026-12-18',
      createdBy: 'camille', createdAt: '2026-11-16T11:30:00', lastEditedBy: 'camille', lastEditedAt: '2026-11-18T10:05:00',
      submittedBy: 'camille', submittedAt: '2026-11-18T10:20:00', decidedBy: 'sofia', decidedAt: '2026-11-20T14:30:00', rejectionReason: null, liveDate: null,
      history: [
        { at: '2026-11-16T11:30:00', by: 'camille', action: 'create', to: 'draft' },
        { at: '2026-11-18T10:05:00', by: 'camille', action: 'edit' },
        { at: '2026-11-18T10:20:00', by: 'camille', action: 'submit', from: 'draft', to: 'submitted' },
        { at: '2026-11-20T14:30:00', by: 'sofia', action: 'approve', from: 'submitted', to: 'approved' },
      ],
    },
    {
      id: 'RB-03', sheetId: 'SS-03', appName: 'Inspection Register', status: 'draft', spec: null,
      dataOwner: 'Sophie Garnier', backupOwner: null, hoursBefore: 22, hoursTarget: 6, errorsBefore: 2, errorsTarget: 0, plannedLive: null,
      createdBy: 'camille', createdAt: '2026-11-26T10:05:00', lastEditedBy: 'camille', lastEditedAt: '2026-11-26T10:05:00',
      submittedBy: null, submittedAt: null, decidedBy: null, decidedAt: null, rejectionReason: null, liveDate: null,
      history: [{ at: '2026-11-26T10:05:00', by: 'camille', action: 'create', to: 'draft' }],
    },
  ];
}

export function createSeed(): AppState {
  let n = 0;
  const aid = () => `AUD-${String(++n).padStart(4, '0')}`;
  const audit: AuditEntry[] = [
    { id: aid(), at: '2026-09-28T09:10:00', personId: 'camille', role: 'pm', action: 'import', recordId: 'M365', recordLabel: 'Microsoft 365 · spreadsheet discovery', changes: [{ field: 'records', kind: 'number', before: '0', after: '14' }] },
    { id: aid(), at: '2026-09-28T09:40:00', personId: 'camille', role: 'pm', action: 'edit', recordId: 'SS-05', recordLabel: 'Overtime and on-call claims.xlsm', changes: [{ field: 'criticality', kind: 'criticality', before: null, after: 'payroll' }] },
    { id: aid(), at: '2026-09-28T09:46:00', personId: 'camille', role: 'pm', action: 'edit', recordId: 'SS-03', recordLabel: 'Statutory inspections register.xlsx', changes: [{ field: 'criticality', kind: 'criticality', before: null, after: 'legal_inspections' }] },
    { id: aid(), at: '2026-10-12T08:30:00', personId: 'camille', role: 'pm', action: 'go_live', recordId: 'SS-13', recordLabel: 'Parts Stock', changes: [{ field: 'status', kind: 'sheetStatus', before: 'approved_for_build', after: 'live' }, { field: 'hoursAfter', kind: 'number', before: '18', after: '4' }] },
    { id: aid(), at: '2026-10-19T17:05:00', personId: 'hugo', role: 'planner', action: 'edit', recordId: 'SS-01', recordLabel: 'Technician rota 2026.xlsm', changes: [{ field: 'issue', kind: 'text', before: null, after: '2026-10-12 · 37 visits rescheduled by phone and 6 missed' }, { field: 'errors90d', kind: 'number', before: '1', after: '2' }] },
    { id: aid(), at: '2026-11-02T10:15:00', personId: 'hugo', role: 'planner', action: 'edit', recordId: 'SS-01', recordLabel: 'Technician rota 2026.xlsm', changes: [{ field: 'errors90d', kind: 'number', before: '2', after: '3' }] },
    { id: aid(), at: '2026-11-09T08:45:00', personId: 'camille', role: 'pm', action: 'go_live', recordId: 'SS-14', recordLabel: 'Fleet Log', changes: [{ field: 'status', kind: 'sheetStatus', before: 'approved_for_build', after: 'live' }, { field: 'hoursAfter', kind: 'number', before: '14', after: '3' }] },
    { id: aid(), at: '2026-11-16T11:30:00', personId: 'camille', role: 'pm', action: 'create', recordId: 'RB-02', recordLabel: 'Subcontractor Invoices', changes: [{ field: 'status', kind: 'requestStatus', before: null, after: 'draft' }] },
    { id: aid(), at: '2026-11-18T10:05:00', personId: 'camille', role: 'pm', action: 'edit', recordId: 'RB-02', recordLabel: 'Subcontractor Invoices', changes: [{ field: 'backupOwner', kind: 'text', before: null, after: 'Karim Benali' }, { field: 'hoursTarget', kind: 'number', before: null, after: '7' }] },
    { id: aid(), at: '2026-11-18T10:20:00', personId: 'camille', role: 'pm', action: 'submit', recordId: 'RB-02', recordLabel: 'Subcontractor Invoices', changes: [{ field: 'status', kind: 'requestStatus', before: 'draft', after: 'submitted' }] },
    { id: aid(), at: '2026-11-20T14:30:00', personId: 'sofia', role: 'it_director', action: 'approve', recordId: 'RB-02', recordLabel: 'Subcontractor Invoices', changes: [{ field: 'status', kind: 'requestStatus', before: 'submitted', after: 'approved' }] },
    { id: aid(), at: '2026-11-20T15:10:00', personId: 'hugo', role: 'planner', action: 'record_hours', recordId: 'SS-14', recordLabel: 'Fleet Log', changes: [{ field: 'hoursAfter', kind: 'number', before: '3', after: '3' }] },
    { id: aid(), at: '2026-11-23T09:20:00', personId: 'hugo', role: 'planner', action: 'create', recordId: 'RB-01', recordLabel: 'Rota Planner', changes: [{ field: 'status', kind: 'requestStatus', before: null, after: 'draft' }] },
    { id: aid(), at: '2026-11-24T14:12:00', personId: 'hugo', role: 'planner', action: 'ai_draft', recordId: 'RB-01', recordLabel: 'Rota Planner', changes: [{ field: 'appSpec', kind: 'text', before: null, after: 'gpt-5.4-mini' }] },
    { id: aid(), at: '2026-11-25T15:40:00', personId: 'hugo', role: 'planner', action: 'edit', recordId: 'RB-01', recordLabel: 'Rota Planner', changes: [{ field: 'backupOwner', kind: 'text', before: null, after: 'Marc Dubois' }, { field: 'hoursTarget', kind: 'number', before: null, after: '8' }] },
    { id: aid(), at: '2026-11-25T16:20:00', personId: 'hugo', role: 'planner', action: 'submit', recordId: 'RB-01', recordLabel: 'Rota Planner', changes: [{ field: 'status', kind: 'requestStatus', before: 'draft', after: 'submitted' }] },
    { id: aid(), at: '2026-11-26T10:05:00', personId: 'camille', role: 'pm', action: 'create', recordId: 'RB-03', recordLabel: 'Inspection Register', changes: [{ field: 'status', kind: 'requestStatus', before: null, after: 'draft' }] },
    { id: aid(), at: '2026-11-27T07:45:00', personId: 'camille', role: 'pm', action: 'integration_refresh', recordId: 'ENTRA', recordLabel: 'Microsoft Entra ID', changes: [{ field: 'records', kind: 'number', before: '12', after: '13' }] },
  ];

  return {
    sheets: sheets(),
    requests: requests(),
    threshold: DEFAULT_THRESHOLD,
    integrations: [
      { id: 'm365', status: 'connected', lastSync: '2026-11-27T07:30:00', records: 14 },
      { id: 'entra', status: 'warning', lastSync: '2026-11-27T07:45:00', records: 13 },
      { id: 'jira', status: 'connected', lastSync: '2026-11-27T07:50:00', records: 3 },
      { id: 'replit_ai', status: 'connected', lastSync: '2026-11-24T14:12:00', records: 1 },
    ],
    audit,
    notifications: [
      { id: 'N-1', at: '2026-11-27T07:46:00', code: 'noBackup', params: { count: 7 }, read: false },
      { id: 'N-2', at: '2026-11-26T10:05:00', code: 'requestCreated', params: { req: 'RB-03', app: 'Inspection Register', by: 'Camille Roux' }, read: false },
      { id: 'N-3', at: '2026-11-25T16:20:00', code: 'requestSubmitted', params: { req: 'RB-01', app: 'Rota Planner', by: 'Hugo Lefebvre' }, read: false },
      { id: 'N-4', at: '2026-11-20T14:30:00', code: 'requestApproved', params: { req: 'RB-02', app: 'Subcontractor Invoices', by: 'Sofia Rinaldi' }, read: true },
      { id: 'N-5', at: '2026-11-09T08:45:00', code: 'appLive', params: { app: 'Fleet Log', hours: 11 }, read: true },
    ],
    aiDrafts: 1,
  };
}

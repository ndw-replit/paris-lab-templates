/** Domain types for the Payroll & Expense Audit Checker. */

export type UserId = "thomas.petit" | "lea.garnier" | "julie.moreau" | "paul.girard";
export type RoleId = "cfo" | "hr_lead" | "expense_accountant" | "internal_audit";
export type Language = "en" | "fr";

export interface User {
  id: UserId;
  name: string;
  role: RoleId;
  initials: string;
}

/** Source fields exactly as received from the accounting / payroll export. Never mutate these. */
export interface SourceLine {
  line_id: string;
  employee: string;
  type: "expense" | "payroll";
  category: "hotel" | "meal" | "train" | "fuel" | "overtime";
  amount_eur: number;
  date: string; // YYYY-MM-DD
  receipt: "yes" | "no" | "n/a";
  approval_ref: string; // "" when missing
  note: string; // "" when empty
}

/** Matched context from connected systems (kept separate from the source fields). */
export interface LineEnrichment {
  site: "Lyon" | "Grenoble" | "Annecy" | "Saint-Etienne";
  sourceSystem: "xero" | "workday";
  receiptRef: string | null; // receipt document reference from Microsoft 365
  stayCity: string | null; // hotels only: city of the stay (drives the EUR 160 / EUR 210 Paris cap)
  attendees: number | null; // meals only: number of people on the bill
}

export type RuleId = "R1" | "R2" | "R3" | "R4" | "R5" | "R6";
export type RuleOutcome = "pass" | "fail" | "na";

export interface RuleResult {
  ruleId: RuleId;
  outcome: RuleOutcome;
  /** Translation key under "ruleResult." explaining the outcome, e.g. "R1.fail". */
  reasonKey: string;
  /** Values interpolated into the translated reason, e.g. { amount: 245, cap: 160, over: 85 }. */
  params: Record<string, string | number>;
  /** Amount in EUR that breaches the rule (0 when not failing). */
  flaggedEur: number;
  /** For R3 duplicates: the line that first claimed the receipt. */
  relatedLineId?: string;
}

export interface LineEvaluation {
  lineId: string;
  results: RuleResult[]; // always 6 entries, R1..R6
  failedRuleIds: RuleId[];
}

export type ReviewStatus = "not_started" | "draft" | "submitted" | "approved" | "rejected";
export type Disposition = "hold" | "request_evidence" | "propose_correction" | "clear_with_evidence";
export type ReviewDomain = "payroll" | "expense";

/** An exception review decision. Approving it records a decision; it never alters the payroll line or a payment. */
export interface ExceptionReview {
  id: string;
  lineId: string;
  ruleId: RuleId;
  domain: ReviewDomain;
  status: ReviewStatus;
  disposition: Disposition | null;
  note: string;
  proposedRecoverableEur: number | null;
  evidenceIds: string[];
  aiDrafted: boolean;
  createdBy: UserId | null;
  createdAt: string | null;
  lastEditedBy: UserId | null;
  lastEditedAt: string | null;
  submittedBy: UserId | null;
  submittedAt: string | null;
  decidedBy: UserId | null;
  decidedAt: string | null;
  rejectionReason: string | null;
}

export type EvidenceKind = "receipt" | "folio" | "approval" | "timesheet" | "email" | "statement" | "note";
export type EvidenceSource = "microsoft365" | "workday" | "xero" | "reviewer";

export interface Evidence {
  id: string;
  lineId: string;
  name: string;
  kind: EvidenceKind;
  source: EvidenceSource;
  description: string;
  addedBy: UserId | null; // null = synced from a connected system
  addedAt: string;
}

export type AuditAction =
  | "create"
  | "edit"
  | "ai_draft"
  | "submit"
  | "approve"
  | "reject"
  | "attach_evidence"
  | "run_checks"
  | "role_switch"
  | "integration_refresh"
  | "export"
  | "reset";

/** field drives translation of before/after: "status" -> status names, "disposition" -> action names, "role" -> role names. */
export interface AuditChange {
  field: "status" | "disposition" | "note" | "proposedRecoverableEur" | "role" | "user" | "lastSync" | "evidence" | "rejectionReason" | "exceptions";
  before: string | null;
  after: string | null;
}

export interface AuditEntry {
  id: string;
  at: string; // ISO timestamp
  userId: UserId;
  role: RoleId; // role held at the time of the action
  action: AuditAction;
  recordType: "review" | "line" | "run" | "integration" | "user" | "workspace" | "report";
  recordId: string;
  changes: AuditChange[];
}

export type IntegrationId = "xero" | "workday" | "microsoft365" | "replit_ai";
export type IntegrationStatus = "connected" | "syncing" | "warning";

export interface Integration {
  id: IntegrationId;
  name: string;
  status: IntegrationStatus;
  lastSyncAt: string;
  recordsSynced: number;
  /** Translation key under "integrations.scope." describing what the system provides. */
  scopeKey: string;
  /** Optional translation key under "integrations.warning." when status is warning. */
  warningKey?: string;
  warningParams?: Record<string, string | number>;
}

export interface CheckRun {
  id: string;
  period: string; // YYYY-MM
  ranAt: string;
  ranBy: UserId;
  linesEvaluated: number;
  rulesEvaluated: number;
  evaluations: number;
  exceptions: number;
}

export interface Notification {
  id: string;
  at: string;
  /** Translation key under "notifications." */
  kind: "review_submitted" | "review_approved" | "checks_completed" | "integration_warning" | "evidence_requested";
  params: Record<string, string | number>;
  recordId?: string;
  read: boolean;
}

export interface Period {
  id: string; // YYYY-MM
  status: "closed" | "in_review" | "open";
  lineCount: number;
}

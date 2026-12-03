export type Lang = 'en' | 'fr';
export type JobRole = 'Directional Driller' | 'MWD/LWD Engineer' | 'Drilling Fluids Engineer' | 'Maintenance Technician' | 'Field Specialist';
export type Country = 'Saudi Arabia' | 'Argentina' | 'Brazil' | 'United States' | 'Norway' | 'United Arab Emirates' | 'Canada' | 'Malaysia';
export type Certificate = 'IWCF' | 'H2S' | 'RAD' | 'BOSIET';
export type SpokenLanguage = 'English' | 'Arabic' | 'Norwegian' | 'Mandarin' | 'Spanish' | 'Malay' | 'Portuguese';
export type PersonId = 'marcus' | 'priya' | 'faris' | 'helena';
export type RoleKey = 'workforce_manager' | 'deployment_partner' | 'operations_manager' | 'productivity_manager';
export type Permission = 'view_records' | 'run_matching' | 'draft_proposal' | 'run_ai' | 'submit_proposal' | 'approve_proposal' | 'reject_proposal' | 'export_plan' | 'export_audit' | 'refresh_integration' | 'reset_workspace';
export type Decision = 'redeploy' | 'share' | 'train_redeploy' | 'hire';
export type DecisionStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export interface Person { id: PersonId; name: string; initials: string; role: RoleKey; email: string }
export interface OpenRole {
  id: string; role: JobRole; level: number; location: Country; start: string;
  certifications: Certificate[]; language: SpokenLanguage | null; rotation: string;
}
export interface Talent {
  id: string; name: string; role: JobRole; level: number; homeCountry: Country;
  availability: 'permanent' | 'share'; availableFrom: string; shareUntil: string | null;
  certifications: Certificate[]; languages: SpokenLanguage[];
  mobility: 'rotator' | 'relocate' | 'home_based'; preferredRotation: string;
}
export type ExclusionCode = 'role' | 'level' | 'home_based' | 'late' | 'share_window' | 'already_matched';
export interface ScoreBreakdown { skill: number; timing: number; coverage: number; certifications: number; mobility: number; rotation: number; language: number }
export interface CandidateCheck {
  person: Talent; eligible: boolean; exclusions: ExclusionCode[]; lateDays: number;
  matchedEarlier?: string; score: number; breakdown: ScoreBreakdown; qualified: boolean;
  missingCertifications: Certificate[]; levelGap: number;
}
export interface PlanItem {
  role: OpenRole; decision: Decision; selected: CandidateCheck | null;
  eligible: CandidateCheck[]; excluded: CandidateCheck[]; backfillFrom: string | null;
}
export interface Proposal {
  roleId: string; status: DecisionStatus; createdBy: PersonId; lastEditedBy: PersonId;
  createdAt: string; lastEditedAt: string; decidedBy?: PersonId; decidedAt?: string;
  text: Record<Lang, string>; rejection?: string; aiModel?: string;
}
export type ActionKey = 'create' | 'edit' | 'ai_draft' | 'submit' | 'approve' | 'reject' | 'revise' | 'role_switch' | 'run_matching' | 'integration_refresh' | 'export' | 'reset';
export interface AuditEntry {
  id: string; at: string; personId: PersonId; role: RoleKey; action: ActionKey;
  record: string; before?: string; after?: string; detail?: string;
}
export interface Integration {
  id: 'hr' | 'competency' | 'resourcing' | 'replit_ai'; status: 'connected' | 'local';
  lastSync: string; records: number;
}
export interface Workspace {
  version: 2; proposals: Record<string, Proposal>; audit: AuditEntry[];
  integrations: Integration[]; aiDraftCount: number;
}

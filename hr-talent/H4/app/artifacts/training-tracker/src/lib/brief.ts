import type { RenewalBriefInput } from '@workspace/api-client-react';
import { brand } from '@/config/brand';
import type { RenewalPlan, TrainingRecord } from '@/data/seed';
import { translations } from '@/i18n/translations';
import { daysRemaining, missingEvidence, policyForCourse, technicianLinkFor } from '@/lib/domain';
import { ownerName, type PlanDraft } from '@/state/workspace';

/** English policy text for the AI prompt (source of truth: coursePolicies). */
export function requirementSummary(record: TrainingRecord): string {
  const p = policyForCourse(record.course);
  if (p.basis === 'skill_required') {
    return `${record.course} is required for technicians with ${p.requiredForSkill} skills (skills-to-course policy). Whether this employee holds ${p.requiredForSkill} duties cannot be confirmed without a technician link.`;
  }
  if (p.basis === 'duties_not_provided') {
    return `${record.course} depends on assigned duties, which are not provided in any source system. Plumbing skills imply no requirement.`;
  }
  return `No requirement inferred for ${record.course}.`;
}

export function technicianLinkText(record: TrainingRecord): string {
  const link = technicianLinkFor(record);
  return link.status === 'linked'
    ? `Linked to SAP technician ${link.technician.name} (${link.technician.techId}) by exact full-name match`
    : 'No exact-name match in SAP technician records';
}

export function buildBriefInput(
  record: TrainingRecord,
  plan: RenewalPlan,
  draft: PlanDraft,
  lang: 'en' | 'fr',
  asOf: string,
): RenewalBriefInput {
  const merged = { ...plan, ...draft };
  return {
    language: lang,
    companyName: brand.companyName,
    asOfDate: asOf,
    employee: record.employee,
    course: record.course,
    completedDate: record.completed,
    expiryDate: record.expires,
    daysRemaining: daysRemaining(record, asOf),
    proposedDate: draft.proposedDate,
    provider: draft.provider,
    planningOwner: ownerName(draft.ownerId),
    notes: draft.notes || null,
    requirementSummary: requirementSummary(record),
    technicianLinkStatus: technicianLinkText(record),
    missingEvidence: missingEvidence(record, merged).map((c) => translations[lang][`evidence.${c}`]),
  };
}

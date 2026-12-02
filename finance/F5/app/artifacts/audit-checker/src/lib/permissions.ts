/**
 * Role permissions and segregation-of-duties checks.
 * Every action in the UI calls can(); disabled controls show t(`perm.${reasonKey}`, reasonParams) as their tooltip.
 */
import type { ExceptionReview, ReviewDomain, RoleId, User } from "./types";

export type PermissionAction =
  | "run_checks"
  | "create_review"
  | "edit_review"
  | "ai_draft"
  | "attach_evidence"
  | "submit_review"
  | "approve_review"
  | "reject_review"
  | "export_report"
  | "export_audit"
  | "refresh_integration"
  | "reset_workspace";

export const PERMISSION_ACTIONS: PermissionAction[] = [
  "run_checks",
  "create_review",
  "edit_review",
  "ai_draft",
  "attach_evidence",
  "submit_review",
  "approve_review",
  "reject_review",
  "export_report",
  "export_audit",
  "refresh_integration",
  "reset_workspace",
];

/** Scope a role holds for an action: "all", a single review domain, or none. */
export type Scope = "all" | ReviewDomain | "none";

export const PERMISSION_MATRIX: Record<RoleId, Record<PermissionAction, Scope>> = {
  cfo: {
    run_checks: "none",
    create_review: "none",
    edit_review: "none",
    ai_draft: "none",
    attach_evidence: "none",
    submit_review: "none",
    approve_review: "all",
    reject_review: "all",
    export_report: "all",
    export_audit: "all",
    refresh_integration: "all",
    reset_workspace: "all",
  },
  hr_lead: {
    run_checks: "none",
    create_review: "payroll",
    edit_review: "payroll",
    ai_draft: "payroll",
    attach_evidence: "payroll",
    submit_review: "payroll",
    approve_review: "none",
    reject_review: "none",
    export_report: "all",
    export_audit: "all",
    refresh_integration: "all",
    reset_workspace: "all",
  },
  expense_accountant: {
    run_checks: "all",
    create_review: "expense",
    edit_review: "expense",
    ai_draft: "expense",
    attach_evidence: "expense",
    submit_review: "expense",
    approve_review: "none",
    reject_review: "none",
    export_report: "all",
    export_audit: "all",
    refresh_integration: "all",
    reset_workspace: "all",
  },
  internal_audit: {
    run_checks: "none",
    create_review: "none",
    edit_review: "none",
    ai_draft: "none",
    attach_evidence: "none",
    submit_review: "none",
    approve_review: "none",
    reject_review: "none",
    export_report: "all",
    export_audit: "all",
    refresh_integration: "none",
    reset_workspace: "all",
  },
};

export interface PermissionCheck {
  allowed: boolean;
  /** Translation key under "perm." explaining why the action is blocked. */
  reasonKey?: "readOnly" | "roleCannot" | "payrollOnly" | "expenseOnly" | "sod" | "notEditable" | "notSubmitted" | "notDraft" | "needsEvidence" | "needsNote" | "needsDisposition";
  reasonParams?: Record<string, string | number>;
}

const MAKER_ACTIONS: PermissionAction[] = ["create_review", "edit_review", "ai_draft", "attach_evidence", "submit_review"];

/**
 * Check whether a user may perform an action, optionally on a specific review.
 * Order: role (read-only / no permission / wrong domain) -> segregation of duties -> workflow state.
 */
export function can(user: User, action: PermissionAction, review?: ExceptionReview | null): PermissionCheck {
  // Segregation of duties is checked first for approvals so the maker sees the specific reason.
  if (review && (action === "approve_review" || action === "reject_review") && isBlockedBySod(user, review)) {
    return { allowed: false, reasonKey: "sod" };
  }
  const scope = PERMISSION_MATRIX[user.role][action];
  if (scope === "none") {
    if (user.role === "internal_audit") return { allowed: false, reasonKey: "readOnly" };
    return { allowed: false, reasonKey: "roleCannot" };
  }
  if (review && scope !== "all" && scope !== review.domain) {
    return { allowed: false, reasonKey: scope === "payroll" ? "payrollOnly" : "expenseOnly" };
  }
  if (!review) return { allowed: true };

  if (action === "approve_review" || action === "reject_review") {
    if (review.createdBy === user.id || review.lastEditedBy === user.id) {
      return { allowed: false, reasonKey: "sod" };
    }
    if (review.status !== "submitted") return { allowed: false, reasonKey: "notSubmitted" };
    return { allowed: true };
  }

  if (MAKER_ACTIONS.includes(action)) {
    if (review.status === "submitted" || review.status === "approved") {
      return { allowed: false, reasonKey: "notEditable" };
    }
    if (action === "submit_review") {
      if (review.status !== "draft") return { allowed: false, reasonKey: "notDraft" };
      if (!review.disposition) return { allowed: false, reasonKey: "needsDisposition" };
      if (!review.note.trim()) return { allowed: false, reasonKey: "needsNote" };
      if (review.disposition === "clear_with_evidence" && review.evidenceIds.length === 0) {
        return { allowed: false, reasonKey: "needsEvidence" };
      }
    }
  }
  return { allowed: true };
}

/** True when segregation of duties blocks this user from approving the review (used for the on-screen notice). */
export function isBlockedBySod(user: User, review: ExceptionReview): boolean {
  return review.createdBy === user.id || review.lastEditedBy === user.id;
}

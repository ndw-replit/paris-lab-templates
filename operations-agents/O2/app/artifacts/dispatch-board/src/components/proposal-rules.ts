import type { Proposal } from "@/data/seed";
import type { Action } from "@/lib/permissions";
import { usePermission } from "@/components/kit";
import { useT } from "@/i18n/translations";

export const draftActionFor = (type: Proposal["type"]): Action =>
  type === "vehicle" ? "draft_vehicle" : type === "resource" ? "draft_resource" : "draft_reassignment";

export function useProposalRules(p: Proposal) {
  const { me, can, reason } = usePermission();
  const t = useT();
  const editAction = draftActionFor(p.type);
  const editable = p.status === "draft" || p.status === "rejected";
  const canEdit = can(editAction) && editable;
  const editReason = !can(editAction) ? reason(editAction) : !editable ? t("perm.notEditable") : "";
  const canSubmit = can("submit_change") && can(editAction) && p.status === "draft";
  const submitReason = !can(editAction) ? reason(editAction) : !can("submit_change") ? reason("submit_change") : p.status !== "draft" ? t("perm.notSubmittable") : "";
  const sod = p.createdBy === me.id || p.lastEditedBy === me.id;
  const decidable = p.status === "submitted";
  const canApprove = can("approve_change") && decidable && !sod;
  const canReject = can("reject_change") && decidable && !sod;
  const sodText = t("perm.sod", { id: p.id });
  const approveReason = sod ? sodText : !can("approve_change") ? reason("approve_change") : !decidable ? t("perm.notDecidable") : "";
  const rejectReason = sod ? t("perm.sodReject", { id: p.id }) : !can("reject_change") ? reason("reject_change") : !decidable ? t("perm.notDecidable") : "";
  const showSod = sod && (p.status === "submitted" || p.status === "draft" || p.status === "rejected");
  return { canEdit, editReason, canSubmit, submitReason, canApprove, approveReason, canReject, rejectReason, sod, showSod, sodText };
}

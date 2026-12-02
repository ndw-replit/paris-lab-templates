import type { RebuildRequest } from '@/data/types';
import { personName, type AppCtx, type Gate } from '@/store/store';

export interface RequestGates {
  edit: Gate;
  ai: Gate;
  submit: Gate;
  decide: Gate;
  live: Gate;
  /** Set when segregation of duties blocks the current person. */
  sodSelf: boolean;
}

export function requestGates(app: Pick<AppCtx, 'gate' | 'person' | 't'>, r: RebuildRequest): RequestGates {
  const { t, person, gate } = app;
  const sodSelf = person.id === r.createdBy || person.id === r.lastEditedBy;

  const lockReason = r.status === 'approved' ? t.req.lockedApproved : r.status === 'submitted' ? t.req.awaitingDecision : null;

  let edit = gate('editRequest');
  if (edit.ok && lockReason) edit = { ok: false, reason: lockReason };

  let ai = gate('runAiDraft');
  if (ai.ok && lockReason) ai = { ok: false, reason: lockReason };

  let submit = gate('submitRequest');
  if (submit.ok) {
    if (r.status !== 'draft' && r.status !== 'rejected') submit = { ok: false, reason: lockReason ?? t.req.notDraft };
    else if (!r.spec) submit = { ok: false, reason: t.req.needSpec };
    else if (!r.backupOwner) submit = { ok: false, reason: t.req.needBackup };
  }

  let decide: Gate;
  if (r.status !== 'submitted') decide = { ok: false, reason: r.status === 'approved' ? t.req.lockedApproved : t.req.notSubmitted };
  else if (sodSelf) decide = { ok: false, reason: t.req.sodTip(personName(person.id)) };
  else decide = gate('decideRequest');

  let live = gate('markLive');
  if (live.ok) {
    if (r.liveDate) live = { ok: false, reason: t.req.alreadyLive };
    else if (r.status !== 'approved') live = { ok: false, reason: t.req.needApproved };
  }

  return { edit, ai, submit, decide, live, sodSelf };
}

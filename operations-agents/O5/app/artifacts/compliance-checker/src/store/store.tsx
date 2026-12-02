import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { storageKey } from '@/config/brand';
import { buildBusinessSeed, buildSeedState, PEOPLE, DEFAULT_PERSON_ID } from '@/data/seed';
import type { Change, Evidence, Gap, IntegrationId, IntegrationStatus, Person, State, Supplier, OriginalRecord } from '@/lib/types';
import { appendAudit, change, latestTs } from '@/lib/audit';
import { addDays, nowTs } from '@/lib/dates';
import { evidenceValidity, runAll, type RunSummary } from '@/lib/rules';
import { can, canDecide, canEditPacket, canSubmit, type PermAction } from '@/lib/permissions';

const KEY = storageKey('workspace');

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as State;
      if (s && s.version === 3) return s;
    }
  } catch {
    /* fall through to seed */
  }
  return buildSeedState();
}

export interface PacketPatch {
  requestSubject?: string;
  requestText?: string;
  aiDrafted?: boolean;
  ownerId?: string;
  dueDate?: string;
  evidence?: Omit<Evidence, 'addedBy' | 'addedAt'>;
}

export function integrationMetrics(s: State): Record<IntegrationId, { records: number; status: IntegrationStatus }> {
  const unsigned = s.suppliers.filter((x) => !x.dpaSigned).length;
  return {
    sap: { records: s.suppliers.length, status: 'connected' },
    docusign: { records: s.suppliers.filter((x) => x.dpaSigned).length, status: unsigned > 0 ? 'warning' : 'connected' },
    m365: { records: s.suppliers.length + s.suppliers.filter((x) => x.safetyCertificate).length, status: 'connected' },
    gmail: { records: s.gaps.filter((g) => g.packet.requestText.trim()).length, status: 'connected' },
    ai: { records: s.aiDrafts, status: 'connected' },
  };
}

export function originalRecord(s: Supplier, rule: Gap['rule'], reviewDate: string): OriginalRecord {
  if (rule === 'insurance')
    return { rule, status: s.insuranceExpiry < reviewDate ? 'expired' : 'on_file', reference: s.policyNumber, date: s.insuranceExpiry };
  if (rule === 'safety_certificate')
    return { rule, status: s.safetyCertificate ? 'on_file' : 'missing', reference: s.safetyRef, date: s.safetyIssueDate };
  return { rule, status: s.dpaSigned ? 'on_file' : 'missing', reference: s.docusignEnvelope, date: s.dpaSignedDate };
}

interface Store {
  state: State;
  me: Person;
  summary: RunSummary;
  supplier: (id: string) => Supplier | undefined;
  can: (a: PermAction, gap?: Gap | null) => ReturnType<typeof can>;
  switchPerson: (id: string) => void;
  setReviewDate: (d: string) => void;
  runChecks: () => { ok: boolean; summary?: RunSummary; newGaps: number };
  updatePacket: (gapId: string, patch: PacketPatch) => 'ok' | 'nochange' | 'denied';
  recordAiDraft: (gapId: string, model: string) => void;
  submitPacket: (gapId: string) => boolean;
  approvePacket: (gapId: string) => { ok: boolean; resolved: boolean };
  rejectPacket: (gapId: string, reason: string) => boolean;
  refreshIntegration: (id: IntegrationId) => boolean;
  resetWorkspace: () => boolean;
  recordExport: (rows: number) => boolean;
  markRead: (ids: string[]) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(load);
  const ref = useRef(state);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);

  const commit = useCallback((next: State) => {
    ref.current = next;
    setState(next);
  }, []);
  const meOf = (s: State) => PEOPLE.find((p) => p.id === s.currentPersonId) ?? PEOPLE.find((p) => p.id === DEFAULT_PERSON_ID)!;
  const label = (s: State, supplierId: string) => {
    const sup = s.suppliers.find((x) => x.id === supplierId);
    return sup ? sup.id + ' ' + sup.name : supplierId;
  };
  const replaceGap = (s: State, g: Gap): Gap[] => s.gaps.map((x) => (x.id === g.id ? g : x));

  const api = useMemo<Store>(() => {
    const me = meOf(state);
    const summary = runAll(state.suppliers, state.lastRun.reviewDate);
    return {
      state,
      me,
      summary,
      supplier: (id) => state.suppliers.find((x) => x.id === id),
      can: (a, gap) => can(me, a, gap),

      switchPerson: (id) => {
        const s = ref.current;
        if (id === s.currentPersonId) return;
        const before = meOf(s);
        const target = PEOPLE.find((p) => p.id === id);
        if (!target) return;
        const audit = appendAudit(s.audit, before, {
          action: 'role_switch',
          recordType: 'person',
          recordId: target.id,
          recordLabel: target.firstName + ' ' + target.lastName,
          changes: [change('person', 'person', before.id, target.id), change('role', 'role', before.role, target.role)],
        });
        commit({ ...s, currentPersonId: id, audit });
      },

      setReviewDate: (d) => {
        if (!d) return;
        commit({ ...ref.current, selectedReviewDate: d });
      },

      runChecks: () => {
        const s = ref.current;
        const me = meOf(s);
        if (!can(me, 'run_checks').allowed) return { ok: false, newGaps: 0 };
        const date = s.selectedReviewDate;
        const sum = runAll(s.suppliers, date);
        const ts = nowTs(latestTs(s.audit));
        let gaps = [...s.gaps];
        let audit = s.audit;
        let newGaps = 0;
        let maxId = gaps.reduce((m, g) => Math.max(m, Number(g.id.slice(4)) || 0), 0);
        for (const sup of s.suppliers) {
          for (const r of sum.bySupplier[sup.id]) {
            if (r.pass) continue;
            if (gaps.some((g) => g.supplierId === sup.id && g.rule === r.rule && !g.resolvedAt)) continue;
            maxId++;
            const id = 'GAP-' + String(maxId).padStart(3, '0');
            const owner = r.rule === 'dpa' ? 'elise' : 'amelie';
            const g: Gap = {
              id, supplierId: sup.id, rule: r.rule, issue: r.issue!, detectedAt: ts, ownerId: owner, dueDate: addDays(date, 7), resolvedAt: null,
              packet: {
                requestSubject: '', requestText: '', aiDrafted: false, evidence: null, approvalStatus: 'draft',
                createdBy: me.id, createdAt: ts, lastEditedBy: me.id, lastEditedAt: ts,
                submittedBy: null, submittedAt: null, decidedBy: null, decidedAt: null, rejectionReason: null,
                history: [{ at: ts, by: me.id, kind: 'create' }],
              },
            };
            gaps.push(g);
            newGaps++;
            audit = appendAudit(audit, me, {
              action: 'create', recordType: 'packet', recordId: id, recordLabel: label(s, sup.id),
              changes: [change('rule', 'rule', null, r.rule), change('approvalStatus', 'status', null, 'draft'), change('owner', 'person', null, owner), change('dueDate', 'date', null, g.dueDate)],
            });
          }
        }
        audit = appendAudit(audit, me, {
          action: 'run_checks', recordType: 'check_run', recordId: 'RUN-' + date, recordLabel: date,
          changes: [
            change('reviewDate', 'date', s.lastRun.reviewDate, date),
            change('checks', 'number', null, sum.checks),
            change('gapsFound', 'number', runAll(s.suppliers, s.lastRun.reviewDate).fails, sum.fails),
          ],
        });
        // keep run entry ordered before creates for readability: fine as appended
        commit({ ...s, gaps, audit, lastRun: { reviewDate: date, runAt: ts, runBy: me.id } });
        return { ok: true, summary: sum, newGaps };
      },

      updatePacket: (gapId, patch) => {
        const s = ref.current;
        const me = meOf(s);
        const gap = s.gaps.find((g) => g.id === gapId);
        if (!gap) return 'denied';
        const action: PermAction = patch.evidence ? 'attach_evidence' : patch.ownerId ? 'assign_owner' : patch.dueDate ? 'edit_due_date' : 'edit_request';
        if (!canEditPacket(me, gap, action).allowed) return 'denied';
        if (patch.ownerId === 'elise' && gap.rule !== 'dpa') return 'denied';
        const p = gap.packet;
        const changes: Change[] = [];
        const next: Gap = { ...gap, packet: { ...p } };
        if (patch.requestSubject !== undefined && patch.requestSubject !== p.requestSubject) {
          changes.push(change('requestSubject', 'text', p.requestSubject, patch.requestSubject));
          next.packet.requestSubject = patch.requestSubject;
        }
        if (patch.requestText !== undefined && patch.requestText !== p.requestText) {
          changes.push(change('requestText', 'text', p.requestText, patch.requestText));
          next.packet.requestText = patch.requestText;
        }
        if (patch.ownerId !== undefined && patch.ownerId !== gap.ownerId) {
          changes.push(change('owner', 'person', gap.ownerId, patch.ownerId));
          next.ownerId = patch.ownerId;
        }
        if (patch.dueDate !== undefined && patch.dueDate !== gap.dueDate) {
          changes.push(change('dueDate', 'date', gap.dueDate, patch.dueDate));
          next.dueDate = patch.dueDate;
        }
        const ts = nowTs(latestTs(s.audit));
        if (patch.evidence) {
          const ev: Evidence = { ...patch.evidence, addedBy: me.id, addedAt: ts };
          const fmt = (e: Evidence | null) => (e ? e.reference + ' · ' + e.effectiveDate + ' → ' + e.expiryDate : null);
          changes.push(change('evidence', 'text', fmt(p.evidence), fmt(ev)));
          next.packet.evidence = ev;
        }
        if (changes.length === 0) return 'nochange';
        if (patch.requestText !== undefined || patch.requestSubject !== undefined) next.packet.aiDrafted = !!patch.aiDrafted || (p.aiDrafted && !patch.requestText);
        if (p.approvalStatus === 'approved' || p.approvalStatus === 'rejected') {
          changes.push(change('approvalStatus', 'status', p.approvalStatus, 'draft'));
          next.packet.approvalStatus = 'draft';
        }
        next.packet.lastEditedBy = me.id;
        next.packet.lastEditedAt = ts;
        next.packet.history = [...p.history, { at: ts, by: me.id, kind: patch.evidence ? 'evidence' : 'edit', fields: changes.map((c) => c.field) }];
        const audit = appendAudit(s.audit, me, { ts, action: 'edit', recordType: 'packet', recordId: gap.id, recordLabel: label(s, gap.supplierId), changes });
        commit({ ...s, gaps: replaceGap(s, next), audit });
        return 'ok';
      },

      recordAiDraft: (gapId, model) => {
        const s = ref.current;
        const me = meOf(s);
        const gap = s.gaps.find((g) => g.id === gapId);
        if (!gap) return;
        const audit = appendAudit(s.audit, me, {
          action: 'ai_draft', recordType: 'packet', recordId: gap.id, recordLabel: label(s, gap.supplierId),
          changes: [change('model', 'text', null, model)],
        });
        const ts = audit[audit.length - 1].ts;
        const next: Gap = { ...gap, packet: { ...gap.packet, history: [...gap.packet.history, { at: ts, by: me.id, kind: 'ai_draft' }] } };
        commit({ ...s, audit, aiDrafts: s.aiDrafts + 1, gaps: replaceGap(s, next) });
      },

      submitPacket: (gapId) => {
        const s = ref.current;
        const me = meOf(s);
        const gap = s.gaps.find((g) => g.id === gapId);
        if (!gap || !canSubmit(me, gap).allowed) return false;
        const ts = nowTs(latestTs(s.audit));
        const next: Gap = {
          ...gap,
          packet: { ...gap.packet, approvalStatus: 'submitted', submittedBy: me.id, submittedAt: ts, rejectionReason: null, decidedBy: null, decidedAt: null,
            history: [...gap.packet.history, { at: ts, by: me.id, kind: 'submit' }] },
        };
        const audit = appendAudit(s.audit, me, { ts, action: 'submit', recordType: 'packet', recordId: gap.id, recordLabel: label(s, gap.supplierId),
          changes: [change('approvalStatus', 'status', gap.packet.approvalStatus, 'submitted')] });
        commit({ ...s, gaps: replaceGap(s, next), audit });
        return true;
      },

      approvePacket: (gapId) => {
        const s = ref.current;
        const me = meOf(s);
        const gap = s.gaps.find((g) => g.id === gapId);
        if (!gap || !canDecide(me, gap).allowed) return { ok: false, resolved: false };
        const ts = nowTs(latestTs(s.audit));
        const ev = gap.packet.evidence;
        const valid = !!ev && evidenceValidity(ev, gap.rule, s.lastRun.reviewDate).valid;
        const changes: Change[] = [change('approvalStatus', 'status', 'submitted', 'approved')];
        let suppliers = s.suppliers;
        const next: Gap = { ...gap, packet: { ...gap.packet, approvalStatus: 'approved', decidedBy: me.id, decidedAt: ts, rejectionReason: null,
          history: [...gap.packet.history, { at: ts, by: me.id, kind: 'approve' }] } };
        if (valid && ev) {
          next.resolvedAt = ts;
          changes.push(change('column', 'column', ev ? 'evidence_received' : 'open', 'resolved'));
          suppliers = s.suppliers.map((sup) => {
            if (sup.id !== gap.supplierId) return sup;
            const original = originalRecord(sup, gap.rule, s.lastRun.reviewDate);
            const n: Supplier = { ...sup, superseded: [...sup.superseded, { gapId: gap.id, rule: gap.rule, original, replacement: ev, approvedBy: me.id, approvedAt: ts }] };
            if (gap.rule === 'insurance') {
              changes.push(change('insuranceExpiry', 'date', sup.insuranceExpiry, ev.expiryDate));
              n.insuranceExpiry = ev.expiryDate;
              n.policyNumber = ev.reference;
            } else if (gap.rule === 'safety_certificate') {
              changes.push(change('safetyCertificate', 'bool', sup.safetyCertificate, true));
              n.safetyCertificate = true;
              n.safetyRef = ev.reference;
              n.safetyIssueDate = ev.effectiveDate;
              n.safetyIssuer = n.safetyIssuer ?? 'MASE';
            } else {
              changes.push(change('dpaSigned', 'bool', sup.dpaSigned, true));
              n.dpaSigned = true;
              n.docusignEnvelope = ev.reference;
              n.dpaSignedDate = ev.effectiveDate;
            }
            return n;
          });
        }
        const audit = appendAudit(s.audit, me, { ts, action: 'approve', recordType: 'packet', recordId: gap.id, recordLabel: label(s, gap.supplierId), changes });
        commit({ ...s, suppliers, gaps: replaceGap(s, next), audit });
        return { ok: true, resolved: valid };
      },

      rejectPacket: (gapId, reason) => {
        const s = ref.current;
        const me = meOf(s);
        const gap = s.gaps.find((g) => g.id === gapId);
        if (!gap || !canDecide(me, gap).allowed || reason.trim().length < 5) return false;
        const ts = nowTs(latestTs(s.audit));
        const next: Gap = { ...gap, packet: { ...gap.packet, approvalStatus: 'rejected', decidedBy: me.id, decidedAt: ts, rejectionReason: reason.trim(),
          history: [...gap.packet.history, { at: ts, by: me.id, kind: 'reject', note: reason.trim() }] } };
        const audit = appendAudit(s.audit, me, { ts, action: 'reject', recordType: 'packet', recordId: gap.id, recordLabel: label(s, gap.supplierId),
          changes: [change('approvalStatus', 'status', 'submitted', 'rejected'), change('rejectionReason', 'text', null, reason.trim())] });
        commit({ ...s, gaps: replaceGap(s, next), audit });
        return true;
      },

      refreshIntegration: (id) => {
        const s = ref.current;
        const me = meOf(s);
        if (!can(me, 'refresh_integrations').allowed) return false;
        const cur = s.integrations.find((i) => i.id === id);
        if (!cur) return false;
        const m = integrationMetrics(s)[id];
        const ts = nowTs(latestTs(s.audit));
        const audit = appendAudit(s.audit, me, { ts, action: 'integration_refresh', recordType: 'integration', recordId: id, recordLabel: id,
          changes: [
            change('lastSync', 'datetime', cur.lastSync, ts),
            change('records', 'number', cur.records, m.records),
            change('status', 'integrationStatus', cur.status, m.status),
          ] });
        commit({ ...s, audit, integrations: s.integrations.map((i) => (i.id === id ? { ...i, lastSync: ts, records: m.records, status: m.status } : i)) });
        return true;
      },

      resetWorkspace: () => {
        const s = ref.current;
        const me = meOf(s);
        if (!can(me, 'reset_workspace').allowed) return false;
        const audit = appendAudit(s.audit, me, { action: 'reset', recordType: 'workspace', recordId: 'workspace', recordLabel: 'workspace',
          changes: [change('gaps', 'number', s.gaps.length, 5)] });
        commit({ ...buildBusinessSeed(), currentPersonId: s.currentPersonId, readNotifications: [], audit });
        return true;
      },

      recordExport: (rows) => {
        const s = ref.current;
        const me = meOf(s);
        if (!can(me, 'export_audit').allowed) return false;
        const audit = appendAudit(s.audit, me, { action: 'export', recordType: 'audit', recordId: 'audit-csv', recordLabel: 'CSV',
          changes: [change('records', 'number', null, rows)] });
        commit({ ...s, audit });
        return true;
      },

      markRead: (ids) => {
        const s = ref.current;
        commit({ ...s, readNotifications: Array.from(new Set([...s.readNotifications, ...ids])) });
      },
    };
  }, [state, commit]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error('StoreProvider missing');
  return c;
}

import { nowIso } from '@/lib/clock';
import { uid } from '@/lib/id';
import { cloneConfig } from '@/data/modules';
import { createSeed } from '@/data/seed';
import type {
  AppState,
  AuditAction,
  Change,
  Configuration,
  IntegrationId,
  Lang,
  ModuleId,
  Pack,
  PersonId,
  Prospect,
  RecordType,
} from '@/data/types';
import { getState, setState } from './store';
import { personById } from './selectors';

function audit(
  s: AppState,
  action: AuditAction,
  recordType: RecordType,
  recordLabel: string,
  changes: Change[] = [],
): AppState {
  const person = s.currentPerson;
  const entry = {
    id: uid('audit'),
    at: nowIso(),
    person,
    role: personById(person).role,
    action,
    recordType,
    recordLabel,
    changes,
  };
  return { ...s, audit: [entry, ...s.audit] };
}

const prospectName = (s: AppState, id: string) => s.prospects.find((p) => p.id === id)?.name ?? id;

export function switchPerson(id: PersonId): void {
  setState((s) => {
    if (s.currentPerson === id) return s;
    const before = personById(s.currentPerson);
    const after = personById(id);
    const next = { ...s, currentPerson: id };
    return audit(next, 'roleSwitch', 'person', `${after.firstName} ${after.lastName}`, [
      { field: 'role', before: before.role, after: after.role, kind: 'role' },
    ]);
  });
}

export function setLanguage(lang: Lang): void {
  setState((s) => ({ ...s, language: lang }));
}

export function resetWorkspace(): void {
  setState((s) => {
    const seed = createSeed();
    const next = { ...seed, currentPerson: s.currentPerson, language: s.language };
    return audit(next, 'reset', 'workspace', 'Workspace');
  });
}

export type PrepPatch = Partial<Pick<Prospect, 'owner' | 'prepDue' | 'moduleId' | 'notes'>>;

export function updatePreparation(prospectId: string, patch: PrepPatch): void {
  setState((s) => {
    const p = s.prospects.find((x) => x.id === prospectId);
    if (!p) return s;
    const changes: Change[] = [];
    if (patch.owner && patch.owner !== p.owner) changes.push({ field: 'owner', before: p.owner, after: patch.owner, kind: 'person' });
    if (patch.prepDue && patch.prepDue !== p.prepDue)
      changes.push({ field: 'prepDue', before: p.prepDue, after: patch.prepDue, kind: 'date' });
    if (patch.moduleId && patch.moduleId !== p.moduleId)
      changes.push({ field: 'module', before: p.moduleId, after: patch.moduleId, kind: 'module' });
    if (patch.notes !== undefined && patch.notes !== p.notes)
      changes.push({ field: 'notes', before: p.notes, after: patch.notes, kind: 'text' });
    if (!changes.length) return s;
    const next = { ...s, prospects: s.prospects.map((x) => (x.id === prospectId ? { ...x, ...patch } : x)) };
    return audit(next, 'edit', 'prospect', p.name, changes);
  });
}

export function createPocFromTemplate(prospectId: string, moduleId: ModuleId): void {
  setState((s) => {
    const p = s.prospects.find((x) => x.id === prospectId);
    if (!p) return s;
    const next = {
      ...s,
      prospects: s.prospects.map((x) => (x.id === prospectId ? { ...x, moduleId } : x)),
      working: { ...s.working, [prospectId]: cloneConfig(s.templates[moduleId]) },
    };
    return audit(next, 'create', 'configuration', p.name, [
      { field: 'module', before: p.moduleId, after: moduleId, kind: 'module' },
    ]);
  });
}

export function updateWorkingConfig(prospectId: string, config: Configuration, change?: Change): void {
  setState((s) => {
    const next = { ...s, working: { ...s.working, [prospectId]: config } };
    return change ? audit(next, 'edit', 'configuration', prospectName(s, prospectId), [change]) : next;
  });
}

export function auditConfigEdit(prospectId: string, change: Change): void {
  setState((s) => audit(s, 'edit', 'configuration', prospectName(s, prospectId), [change]));
}

export function changeModule(prospectId: string, moduleId: ModuleId): void {
  setState((s) => {
    const p = s.prospects.find((x) => x.id === prospectId);
    if (!p) return s;
    const before = s.working[prospectId]?.moduleId ?? p.moduleId;
    const next = {
      ...s,
      prospects: s.prospects.map((x) => (x.id === prospectId ? { ...x, moduleId } : x)),
      working: { ...s.working, [prospectId]: cloneConfig(s.templates[moduleId]) },
    };
    return audit(next, 'edit', 'configuration', p.name, [{ field: 'module', before, after: moduleId, kind: 'module' }]);
  });
}

export function saveVersion(prospectId: string, name: string): number {
  let number = 0;
  setState((s) => {
    const cfg = s.working[prospectId];
    if (!cfg) return s;
    number = Math.max(0, ...s.versions.filter((v) => v.prospectId === prospectId).map((v) => v.number)) + 1;
    const version = {
      id: uid(`ver-${prospectId}`),
      prospectId,
      number,
      name: name.trim(),
      createdBy: s.currentPerson,
      createdAt: nowIso(),
      config: cloneConfig(cfg),
    };
    const next = { ...s, versions: [...s.versions, version] };
    return audit(next, 'create', 'version', `${prospectName(s, prospectId)} · v${number}`, [
      { field: 'version', before: '', after: `v${number} · ${name.trim()}`, kind: 'text' },
    ]);
  });
  return number;
}

export function saveAsModuleDefault(prospectId: string): void {
  setState((s) => {
    const cfg = s.working[prospectId];
    if (!cfg) return s;
    const next = { ...s, templates: { ...s.templates, [cfg.moduleId]: cloneConfig(cfg) } };
    return audit(next, 'edit', 'module', cfg.moduleId, [{ field: 'module', before: cfg.moduleId, after: cfg.moduleId, kind: 'module' }]);
  });
}

/** Applies an edit to a pack; a Rejected pack returns to Draft. */
function editPack(s: AppState, packId: string, patch: Partial<Pack>, changes: Change[]): AppState {
  const pack = s.packs.find((p) => p.id === packId);
  if (!pack) return s;
  const allChanges = [...changes];
  let status = pack.status;
  let history = pack.history;
  if (pack.status === 'rejected') {
    status = 'draft';
    history = [...history, { status: 'draft', at: nowIso(), by: s.currentPerson }];
    allChanges.push({ field: 'status', before: 'rejected', after: 'draft', kind: 'status' });
  }
  const next = {
    ...s,
    packs: s.packs.map((p) => (p.id === packId ? { ...p, ...patch, status, history, lastEditedBy: s.currentPerson } : p)),
  };
  return audit(next, 'edit', 'pack', prospectName(s, pack.prospectId), allChanges);
}

export function setPackVersion(packId: string, versionId: string): void {
  setState((s) => {
    const pack = s.packs.find((p) => p.id === packId);
    const before = s.versions.find((v) => v.id === pack?.versionId);
    const after = s.versions.find((v) => v.id === versionId);
    if (!pack || !after) return s;
    return editPack(s, packId, { versionId }, [
      { field: 'version', before: before ? `v${before.number}` : '', after: `v${after.number}`, kind: 'text' },
    ]);
  });
}

export function saveTalkTrack(packId: string, text: string): void {
  setState((s) => {
    const pack = s.packs.find((p) => p.id === packId);
    if (!pack) return s;
    const short = (t: string) => (t.length > 80 ? `${t.slice(0, 80)}…` : t);
    return editPack(s, packId, { talkTrack: text, talkTrackSavedAt: nowIso() }, [
      { field: 'talkTrack', before: short(pack.talkTrack), after: short(text), kind: 'text' },
    ]);
  });
}

export function toggleChecklist(packId: string, itemId: string): void {
  setState((s) => {
    const pack = s.packs.find((p) => p.id === packId);
    if (!pack) return s;
    const item = pack.checklist.find((c) => c.id === itemId);
    if (!item) return s;
    const checklist = pack.checklist.map((c) => (c.id === itemId ? { ...c, done: !c.done } : c));
    const doneBefore = pack.checklist.filter((c) => c.done).length;
    const doneAfter = checklist.filter((c) => c.done).length;
    return editPack(s, packId, { checklist }, [
      {
        field: 'checklist',
        before: `${doneBefore}/${checklist.length}`,
        after: `${doneAfter}/${checklist.length}`,
        kind: 'text',
      },
    ]);
  });
}

export function recordAiDraft(packId: string): void {
  setState((s) => {
    const pack = s.packs.find((p) => p.id === packId);
    if (!pack) return s;
    const at = nowIso();
    const next = {
      ...s,
      integrations: s.integrations.map((i) =>
        i.id === 'replitai' ? { ...i, records: i.records + 1, lastSync: at, status: 'connected' as const } : i,
      ),
    };
    return audit(next, 'aiDraft', 'pack', prospectName(s, pack.prospectId));
  });
}

function transition(packId: string, to: Pack['status'], action: AuditAction, reason?: string): void {
  setState((s) => {
    const pack = s.packs.find((p) => p.id === packId);
    if (!pack) return s;
    const next = {
      ...s,
      packs: s.packs.map((p) =>
        p.id === packId
          ? {
              ...p,
              status: to,
              ...(action === 'submit' ? { lastEditedBy: s.currentPerson } : {}),
              history: [...p.history, { status: to, at: nowIso(), by: s.currentPerson, reason }],
            }
          : p,
      ),
    };
    const changes: Change[] = [{ field: 'status', before: pack.status, after: to, kind: 'status' }];
    if (reason) changes.push({ field: 'reason', before: '', after: reason, kind: 'text' });
    return audit(next, action, 'pack', prospectName(s, pack.prospectId), changes);
  });
}

export const submitPack = (id: string) => transition(id, 'submitted', 'submit');
export const approvePack = (id: string) => transition(id, 'approved', 'approve');
export const rejectPack = (id: string, reason: string) => transition(id, 'rejected', 'reject', reason);

export function refreshIntegration(id: IntegrationId): void {
  setState((s) => {
    const integ = s.integrations.find((i) => i.id === id);
    if (!integ) return s;
    const at = nowIso();
    const next = {
      ...s,
      integrations: s.integrations.map((i) => (i.id === id ? { ...i, status: 'connected' as const, lastSync: at } : i)),
    };
    return audit(next, 'integrationRefresh', 'integration', integ.name, [
      { field: 'lastSync', before: integ.lastSync, after: at, kind: 'datetime' },
      { field: 'status', before: integ.status, after: 'connected', kind: 'integrationStatus' },
    ]);
  });
}

export function markNotificationRead(id: string): void {
  setState((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) }));
}

export function markAllRead(): void {
  setState((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
}

export { getState };

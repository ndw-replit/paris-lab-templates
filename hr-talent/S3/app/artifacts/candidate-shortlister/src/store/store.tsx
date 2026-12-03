import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { brand } from '@/config/brand';
import { buildSeedWorkspace, DEFAULT_PERSON_ID, OPEN_ROLES, PEOPLE, TALENT } from '@/data/seed';
import { useI18n } from '@/i18n/i18n';
import { toast } from '@/hooks/use-toast';
import { translations } from '@/i18n/translations';
import { runMatching } from '@/lib/business-rules';
import { nowStamp } from '@/lib/format';
import { permissionGate, personById, proposalGate } from '@/lib/permissions';
import type { ActionKey, AuditEntry, DecisionStatus, Integration, Permission, Person, PersonId, PlanItem, Workspace } from '@/lib/types';

const WS_KEY = brand.storageKey;
const PERSON_KEY = `${brand.storageKey}.person`;
type Drawer = { kind: 'role' | 'person' | 'proposal'; id: string } | null;
function load(): Workspace {
  try {
    const raw = localStorage.getItem(WS_KEY);
    if (raw) {
      const value = JSON.parse(raw);
      if (value.version === 2 && value.proposals && OPEN_ROLES.every((role) => value.proposals[role.id]?.text) && Array.isArray(value.audit)) return value;
      throw new Error('Invalid workspace structure');
    }
  } catch {
    // Recover visibly rather than leaving a corrupt workspace without explanation.
    const savedLang = localStorage.getItem(`${brand.storageKey}.lang`);
    const lang = savedLang === 'fr' ? 'fr' : 'en';
    queueMicrotask(() => toast({ title: translations[lang]['common.error'], description: translations[lang]['storage.recovered'], variant: 'destructive' }));
  }
  return buildSeedWorkspace();
}
interface StoreValue {
  ws: Workspace; person: Person; plan: PlanItem[]; drawer: Drawer;
  openRole: (id: string) => void; openPerson: (id: string) => void; openProposal: (id: string) => void; closeDrawer: () => void;
  switchPerson: (id: PersonId) => void;
  saveProposal: (id: string, text: string, model?: string) => void;
  transition: (id: string, status: DecisionStatus, comment?: string) => void;
  runMatching: () => void; refreshIntegration: (id: Integration['id']) => void;
  logExport: (record: '@plan' | '@audit', count: number) => void; reset: () => void;
}
const Ctx = createContext<StoreValue | null>(null);
const uid = () => crypto.randomUUID();
export function StoreProvider({ children }: { children: ReactNode }) {
  const { t, lang } = useI18n();
  const [ws, setWs] = useState<Workspace>(load);
  const [personId, setPersonId] = useState<PersonId>(() => {
    const id = localStorage.getItem(PERSON_KEY) as PersonId | null;
    return id && personById(id) ? id : DEFAULT_PERSON_ID;
  });
  const [drawer, setDrawer] = useState<Drawer>(null);
  const plan = useMemo(() => runMatching(OPEN_ROLES, TALENT), []);
  const person = personById(personId) ?? PEOPLE[1];
  const wsRef = useRef(ws); wsRef.current = ws;
  useEffect(() => {
    try { localStorage.setItem(WS_KEY, JSON.stringify(ws)); }
    catch { toast({ title: t('common.error'), description: t('storage.error'), variant: 'destructive' }); }
  }, [ws, t]);
  const entry = (action: ActionKey, record: string, extra: Partial<AuditEntry> = {}): AuditEntry => ({
    id: uid(), at: nowStamp(), personId: person.id, role: person.role, action, record, ...extra,
  });
  const deny = (reason: string) => toast({ title: t('toast.denied'), description: t(reason), variant: 'destructive' });
  const allowed = (permission: Permission) => {
    const gate = permissionGate(person, permission);
    if (!gate.allowed) deny(gate.reason!);
    return gate.allowed;
  };
  const value: StoreValue = {
    ws, person, plan, drawer,
    openRole: (id) => setDrawer({ kind: 'role', id }),
    openPerson: (id) => setDrawer({ kind: 'person', id }),
    openProposal: (id) => setDrawer({ kind: 'proposal', id }),
    closeDrawer: () => setDrawer(null),
    switchPerson: (id) => {
      if (id === personId || !personById(id)) return;
      const e = entry('role_switch', '@session', { before: personId, after: id });
      setWs((prev) => ({ ...prev, audit: [...prev.audit, e] }));
      localStorage.setItem(PERSON_KEY, id); setPersonId(id);
    },
    saveProposal: (id, text, model) => {
      const role = OPEN_ROLES.find((r) => r.id === id);
      const proposal = wsRef.current.proposals[id];
      if (!role || !proposal) return;
      const gate = proposalGate(person, model ? 'run_ai' : 'draft_proposal', role, proposal);
      if (!gate.allowed) { deny(gate.reason!); return; }
      if (!text.trim()) { deny('proposal.required'); return; }
      const e = entry(model ? 'ai_draft' : 'edit', id);
      setWs((prev) => ({
        ...prev,
        proposals: { ...prev.proposals, [id]: { ...prev.proposals[id], text: { ...prev.proposals[id].text, [lang]: text.trim() }, lastEditedBy: person.id, lastEditedAt: e.at, ...(model ? { aiModel: model } : {}) } },
        audit: [...prev.audit, e], aiDraftCount: prev.aiDraftCount + (model ? 1 : 0),
        integrations: prev.integrations.map((i) => i.id === 'replit_ai' && model ? { ...i, records: prev.aiDraftCount + 1, lastSync: e.at } : i),
      }));
      toast({ title: t('toast.saved') });
    },
    transition: (id, status, comment) => {
      const role = OPEN_ROLES.find((r) => r.id === id);
      const proposal = wsRef.current.proposals[id];
      if (!role || !proposal) return;
      const permission = status === 'submitted' ? 'submit_proposal' : status === 'approved' ? 'approve_proposal' : status === 'rejected' ? 'reject_proposal' : 'draft_proposal';
      const gate = status === 'draft'
        ? permissionGate(person, permission, role) : proposalGate(person, permission, role, proposal);
      if (!gate.allowed) { deny(gate.reason!); return; }
      if (status === 'draft' && proposal.status !== 'rejected') { deny('deny.rejected'); return; }
      if (status === 'submitted' && !proposal.text[lang].trim()) { deny('proposal.required'); return; }
      if ((status === 'approved' || status === 'rejected') && !comment?.trim()) { deny('proposal.commentRequired'); return; }
      const action = status === 'submitted' ? 'submit' : status === 'approved' ? 'approve' : status === 'rejected' ? 'reject' : 'revise';
      const e = entry(action, id, { before: proposal.status, after: status, ...(comment?.trim() ? { detail: comment.trim() } : {}) });
      setWs((prev) => ({
        ...prev, proposals: { ...prev.proposals, [id]: {
          ...prev.proposals[id], status,
          ...(status === 'approved' || status === 'rejected' ? { decidedBy: person.id, decidedAt: e.at } : {}),
          ...(status === 'rejected' ? { rejection: comment!.trim() } : {}),
          ...(status === 'draft' ? { lastEditedBy: person.id, lastEditedAt: e.at, decidedBy: undefined, decidedAt: undefined } : {}),
        } }, audit: [...prev.audit, e],
      }));
      toast({ title: t('toast.updated'), description: `${id} · ${t(`status.${status}`)}` });
    },
    runMatching: () => {
      if (!allowed('run_matching')) return;
      // Source data is unchanged: recalculation must produce identical assignments.
      const result = runMatching(OPEN_ROLES, TALENT);
      const e = entry('run_matching', '@plan', { after: String(result.length) });
      setWs((prev) => ({ ...prev, audit: [...prev.audit, e] }));
      toast({ title: t('toast.matching'), description: t('toast.matchingBody', { roles: result.length, people: TALENT.length }) });
    },
    refreshIntegration: (id) => {
      if (!allowed('refresh_integration')) return;
      const e = entry('integration_refresh', id);
      setWs((prev) => ({
        ...prev, integrations: prev.integrations.map((i) => i.id === id ? { ...i, lastSync: e.at } : i),
        audit: [...prev.audit, e],
      }));
      toast({ title: t('toast.updated'), description: t(`integration.${id}`) });
    },
    logExport: (record, count) => {
      if (!allowed(record === '@audit' ? 'export_audit' : 'export_plan')) return;
      const e = entry('export', record, { after: String(count) });
      setWs((prev) => ({ ...prev, audit: [...prev.audit, e] }));
      toast({ title: t('toast.export') });
    },
    reset: () => {
      if (!allowed('reset_workspace')) return;
      const e = entry('reset', '@workspace');
      setWs({ ...buildSeedWorkspace(), audit: [...wsRef.current.audit, e] });
      setDrawer(null);
      toast({ title: t('reset.menu') });
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStore outside provider');
  return ctx;
}

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { brand } from '@/config/brand';
import { createSeed, DEFAULT_PERSON_ID } from '@/data/seed';
import { getDict, interpolate } from '@/i18n/format';
import { nowIso } from '@/lib/clock';
import { blockedBySegregation, roleCan, type Permission } from '@/lib/permissions';
import type {
  AppNotification,
  AuditAction,
  AuditChange,
  AuditEntry,
  AuditRecordType,
  Booking,
  BookingPhoto,
  BookingStatus,
  IntegrationId,
  Lang,
  NotificationKind,
  Person,
  PersonId,
  Priority,
  ProductBrief,
  RepairCategory,
  RoleKey,
  SlotPeriod,
  ThemeId,
  UserStory,
  WorkspaceData,
} from '@/lib/types';

export interface WizardDraft {
  step: 1 | 2 | 3;
  buildingId: string;
  category: RepairCategory | '';
  description: string;
  photo: BookingPhoto | null;
  slotDate: string;
  slotPeriod: SlotPeriod | '';
  confirmedId: string | null;
}

export const emptyWizard = (): WizardDraft => ({
  step: 1,
  buildingId: '',
  category: '',
  description: '',
  photo: null,
  slotDate: '',
  slotPeriod: '',
  confirmedId: null,
});

interface Persisted {
  data: WorkspaceData;
  personId: PersonId;
  lang: Lang;
  wizard: WizardDraft;
  sidebarCollapsed: boolean;
}

export type BriefPatch = Partial<
  Pick<
    ProductBrief,
    | 'title'
    | 'goal'
    | 'problem'
    | 'scope'
    | 'outOfScope'
    | 'stories'
    | 'themeIds'
    | 'pilotSiteIds'
    | 'durationWeeks'
    | 'successMeasure'
    | 'risks'
    | 'aiDrafted'
  >
>;

export type StoryPatch = Partial<Pick<UserStory, 'title' | 'story' | 'acceptanceCriteria' | 'ownerId'>>;

export const BOOKING_FLOW: BookingStatus[] = ['received', 'scheduled', 'onTheWay', 'completed'];
const KEY = `${brand.storageKey}:workspace:v1`;

function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Persisted;
      if (p && p.data && Array.isArray(p.data.comments) && p.personId) {
        return { ...p, wizard: p.wizard ?? emptyWizard(), sidebarCollapsed: !!p.sidebarCollapsed };
      }
    }
  } catch {
    /* ignore corrupt storage */
  }
  return {
    data: createSeed(),
    personId: DEFAULT_PERSON_ID,
    lang: brand.defaultLanguage,
    wizard: emptyWizard(),
    sidebarCollapsed: false,
  };
}

const nextId = (ids: string[], prefix: string, pad: number) => {
  let max = 0;
  for (const id of ids) {
    const n = parseInt(id.replace(/\D/g, ''), 10);
    if (!Number.isNaN(n) && n > max) max = n;
  }
  return `${prefix}${String(max + 1).padStart(pad, '0')}`;
};

const briefLabel = (b: { title: string; version: number }) => `${b.title} v${b.version}`;

function diffBrief(before: ProductBrief, patch: BriefPatch, data: WorkspaceData): AuditChange[] {
  const out: AuditChange[] = [];
  const texts = ['title', 'goal', 'problem', 'scope', 'outOfScope', 'successMeasure'] as const;
  for (const k of texts) {
    if (patch[k] !== undefined && patch[k] !== before[k]) {
      out.push({ field: k, before: before[k], after: patch[k] as string, valueType: 'text' });
    }
  }
  if (patch.durationWeeks !== undefined && patch.durationWeeks !== before.durationWeeks) {
    out.push({ field: 'durationWeeks', before: String(before.durationWeeks), after: String(patch.durationWeeks), valueType: 'number' });
  }
  const bName = (id: string) => data.buildings.find((b) => b.id === id)?.name ?? id;
  const list = (field: string, a: string[], b: string[] | undefined, sep = ', ') => {
    if (b === undefined) return;
    if (a.join('\u0001') !== b.join('\u0001')) {
      out.push({ field, before: a.join(sep), after: b.join(sep), valueType: 'list' });
    }
  };
  list('pilotSites', before.pilotSiteIds.map(bName), patch.pilotSiteIds?.map(bName));
  list('themes', before.themeIds, patch.themeIds);
  list(
    'stories',
    before.stories.map((s) => s.title),
    patch.stories?.map((s) => s.title),
    ' | ',
  );
  if (
    patch.stories &&
    before.stories.map((s) => s.title).join('|') === patch.stories.map((s) => s.title).join('|') &&
    JSON.stringify(before.stories) !== JSON.stringify(patch.stories)
  ) {
    out.push({
      field: 'acceptanceCriteria',
      before: String(before.stories.reduce((n, s) => n + s.acceptanceCriteria.length, 0)),
      after: String(patch.stories.reduce((n, s) => n + s.acceptanceCriteria.length, 0)),
      valueType: 'number',
    });
  }
  list('risks', before.risks, patch.risks, ' | ');
  return out;
}

export function approvalBlockReason(
  brief: ProductBrief,
  personId: PersonId,
  role: RoleKey,
  lang: Lang,
): string | null {
  const t = getDict(lang);
  if (blockedBySegregation(personId, brief)) return t.toasts.segregation;
  if (!roleCan(role, 'brief.approve')) return t.permissionReasons['brief.approve'];
  if (brief.status !== 'submitted') return t.toasts.notSubmitted;
  return null;
}

export function briefLockReason(brief: ProductBrief, role: RoleKey, lang: Lang): string | null {
  const t = getDict(lang);
  if (!roleCan(role, 'brief.edit')) return t.permissionReasons['brief.edit'];
  if (brief.status !== 'draft') return interpolate(t.toasts.locked, { status: t.approval[brief.status].toLowerCase() });
  return null;
}

export function assignTechnician(data: WorkspaceData, buildingId: string, category: RepairCategory) {
  const building = data.buildings.find((b) => b.id === buildingId);
  return (
    data.technicians.find((x) => x.specialty === category) ??
    data.technicians.find((x) => x.region === building?.region) ??
    data.technicians[0]
  );
}

interface Ctx {
  state: Persisted;
  data: WorkspaceData;
  lang: Lang;
  person: Person;
  role: RoleKey;
  wizard: WizardDraft;
  sidebarCollapsed: boolean;
  refreshing: IntegrationId[];
  actions: Actions;
}

interface Actions {
  switchPerson: (id: PersonId) => void;
  setLang: (lang: Lang) => void;
  toggleSidebar: () => void;
  resetWorkspace: () => boolean;
  markAllRead: () => void;
  markRead: (id: string) => void;
  setThemePriority: (themeId: ThemeId, priority: Priority) => boolean;
  classifyComment: (commentId: string, themeId: ThemeId) => boolean;
  updateStory: (id: string, patch: StoryPatch) => boolean;
  createStory: (input: {
    title: string;
    story: string;
    ownerId: PersonId;
    acceptanceCriteria: string[];
    commentIds: string[];
  }) => string | null;
  createBrief: () => string | null;
  saveBrief: (id: string, patch: BriefPatch, quiet?: boolean) => boolean;
  applyAiDraft: (id: string, patch: BriefPatch) => boolean;
  submitBrief: (id: string) => boolean;
  approveBrief: (id: string) => boolean;
  rejectBrief: (id: string, reason: string) => boolean;
  reviseBrief: (id: string) => boolean;
  setWizard: (patch: Partial<WizardDraft>) => void;
  resetWizard: () => void;
  createBooking: () => string | null;
  advanceBooking: (id: string) => boolean;
  refreshIntegration: (id: IntegrationId) => boolean;
  recordExport: (rows: number) => boolean;
}

const WorkspaceContext = createContext<Ctx | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(load);
  const [refreshing, setRefreshing] = useState<IntegrationId[]>([]);
  const ref = useRef(state);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full: keep running in memory */
    }
    document.documentElement.lang = state.lang;
  }, [state]);

  const actions = useMemo<Actions>(() => {
    const commit = (fn: (s: Persisted) => Persisted) => {
      const next = fn(ref.current);
      ref.current = next;
      setState(next);
    };
    const cur = () => ref.current;
    const me = () => cur().data.people.find((p) => p.id === cur().personId)!;
    const T = () => getDict(cur().lang);
    const f = interpolate;

    const guard = (perm: Permission) => {
      if (roleCan(me().role, perm)) return true;
      toast.error(f(T().toasts.notAllowed, { reason: T().permissionReasons[perm] }));
      return false;
    };

    const audit = (
      d: WorkspaceData,
      e: {
        action: AuditAction;
        recordType: AuditRecordType;
        recordId: string;
        recordLabel: string;
        changes: AuditChange[];
        note?: string;
        role?: RoleKey;
      },
    ): AuditEntry => ({
      id: nextId(d.audit.map((a) => a.id), 'AUD-', 4),
      at: nowIso(),
      personId: cur().personId,
      role: e.role ?? me().role,
      action: e.action,
      recordType: e.recordType,
      recordId: e.recordId,
      recordLabel: e.recordLabel,
      changes: e.changes,
      ...(e.note ? { note: e.note } : {}),
    });

    const notif = (
      d: WorkspaceData,
      kind: NotificationKind,
      params: Record<string, string | number>,
      href: string,
    ): AppNotification => ({
      id: nextId(d.notifications.map((n) => n.id), 'NOT-', 3),
      at: nowIso(),
      kind,
      params,
      href,
      read: false,
    });

    const withData = (fn: (d: WorkspaceData) => WorkspaceData) => commit((s) => ({ ...s, data: fn(s.data) }));
    const findBrief = (id: string) => cur().data.briefs.find((b) => b.id === id);
    const approverName = () =>
      cur().data.people.find((p) => roleCan(p.role, 'brief.approve'))?.name ?? '';

    const a: Actions = {
      switchPerson(id) {
        const before = me();
        const after = cur().data.people.find((p) => p.id === id);
        if (!after || after.id === before.id) return;
        commit((s) => {
          const entry = {
            ...audit(s.data, {
              action: 'roleSwitch',
              recordType: 'person',
              recordId: after.id,
              recordLabel: after.name,
              changes: [
                { field: 'role', before: before.role, after: after.role, valueType: 'role' },
                { field: 'owner', before: before.id, after: after.id, valueType: 'person' },
              ],
              role: after.role,
            }),
            personId: after.id,
          };
          return { ...s, personId: after.id, data: { ...s.data, audit: [...s.data.audit, entry] } };
        });
        toast.success(f(T().toasts.roleSwitched, { person: after.name, role: T().roles[after.role] }));
      },
      setLang(lang) {
        commit((s) => ({ ...s, lang }));
        toast.success(getDict(lang).toasts.langSwitched);
      },
      toggleSidebar() {
        commit((s) => ({ ...s, sidebarCollapsed: !s.sidebarCollapsed }));
      },
      resetWorkspace() {
        if (!guard('workspace.reset')) return false;
        commit((s) => {
          const seed = createSeed();
          const entry = audit(seed, {
            action: 'reset',
            recordType: 'workspace',
            recordId: 'workspace',
            recordLabel: brand.appName,
            changes: [],
          });
          return { ...s, wizard: emptyWizard(), data: { ...seed, audit: [...seed.audit, entry] } };
        });
        setRefreshing([]);
        toast.success(T().toasts.reset);
        return true;
      },
      markAllRead() {
        withData((d) => ({ ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })) }));
        toast.success(T().toasts.notificationsRead);
      },
      markRead(id) {
        withData((d) => ({ ...d, notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) }));
      },
      setThemePriority(themeId, priority) {
        if (!guard('theme.prioritize')) return false;
        const th = cur().data.themes.find((x) => x.id === themeId);
        if (!th || th.priority === priority) return false;
        withData((d) => ({
          ...d,
          themes: d.themes.map((x) => (x.id === themeId ? { ...x, priority } : x)),
          audit: [
            ...d.audit,
            audit(d, {
              action: 'edit',
              recordType: 'theme',
              recordId: themeId,
              recordLabel: themeId,
              changes: [{ field: 'priority', before: th.priority, after: priority, valueType: 'priority' }],
            }),
          ],
        }));
        toast.success(f(T().toasts.priority, { theme: T().themes[themeId], priority: T().priority[priority] }));
        return true;
      },
      classifyComment(commentId, themeId) {
        if (!guard('feedback.classify')) return false;
        const c = cur().data.comments.find((x) => x.id === commentId);
        if (!c || c.themeId === themeId) return false;
        const newTheme = cur().data.themes.find((x) => x.id === themeId);
        const newBacklog = c.backlogItemId ? (newTheme?.backlogItemId ?? null) : null;
        const changes: AuditChange[] = [{ field: 'theme', before: c.themeId, after: themeId, valueType: 'theme' }];
        if (newBacklog !== c.backlogItemId) {
          changes.push({ field: 'backlogItem', before: c.backlogItemId, after: newBacklog, valueType: 'text' });
        }
        withData((d) => ({
          ...d,
          comments: d.comments.map((x) => (x.id === commentId ? { ...x, themeId, backlogItemId: newBacklog } : x)),
          audit: [...d.audit, audit(d, { action: 'edit', recordType: 'comment', recordId: commentId, recordLabel: commentId, changes })],
        }));
        toast.success(f(T().toasts.classified, { id: commentId, theme: T().themes[themeId] }));
        return true;
      },
      updateStory(id, patch) {
        if (!guard('story.edit')) return false;
        const s = cur().data.stories.find((x) => x.id === id);
        if (!s) return false;
        const changes: AuditChange[] = [];
        if (patch.title !== undefined && patch.title !== s.title)
          changes.push({ field: 'title', before: s.title, after: patch.title, valueType: 'text' });
        if (patch.story !== undefined && patch.story !== s.story)
          changes.push({ field: 'story', before: s.story, after: patch.story, valueType: 'text' });
        if (patch.ownerId !== undefined && patch.ownerId !== s.ownerId)
          changes.push({ field: 'owner', before: s.ownerId, after: patch.ownerId, valueType: 'person' });
        if (
          patch.acceptanceCriteria !== undefined &&
          patch.acceptanceCriteria.join('\u0001') !== s.acceptanceCriteria.join('\u0001')
        )
          changes.push({
            field: 'acceptanceCriteria',
            before: s.acceptanceCriteria.join(' | '),
            after: patch.acceptanceCriteria.join(' | '),
            valueType: 'list',
          });
        if (!changes.length) {
          toast(T().toasts.noChanges);
          return false;
        }
        withData((d) => ({
          ...d,
          stories: d.stories.map((x) =>
            x.id === id ? { ...x, ...patch, updatedBy: cur().personId, updatedAt: nowIso() } : x,
          ),
          audit: [...d.audit, audit(d, { action: 'edit', recordType: 'story', recordId: id, recordLabel: patch.title ?? s.title, changes })],
        }));
        if (changes.length === 1 && changes[0].field === 'owner') {
          const p = cur().data.people.find((x) => x.id === patch.ownerId);
          toast.success(f(T().toasts.storyOwner, { id, person: p?.name ?? '' }));
        } else toast.success(f(T().toasts.storySaved, { id }));
        return true;
      },
      createStory(input) {
        if (!guard('story.create')) return null;
        const d0 = cur().data;
        const comments = d0.comments.filter((c) => input.commentIds.includes(c.id));
        const counts = new Map<ThemeId, number>();
        comments.forEach((c) => counts.set(c.themeId, (counts.get(c.themeId) ?? 0) + 1));
        const themeId = [...counts.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] ?? 'arrival';
        const theme = d0.themes.find((x) => x.id === themeId);
        const id = nextId(d0.stories.map((s) => s.id), 'US-', 2);
        const at = nowIso();
        const story: UserStory = {
          id,
          title: input.title.trim(),
          story: input.story.trim(),
          themeId,
          commentIds: comments.map((c) => c.id),
          acceptanceCriteria: input.acceptanceCriteria.map((x) => x.trim()).filter(Boolean),
          ownerId: input.ownerId,
          backlogItemId: theme?.backlogItemId ?? null,
          createdBy: cur().personId,
          createdAt: at,
          updatedBy: cur().personId,
          updatedAt: at,
        };
        withData((d) => ({
          ...d,
          stories: [...d.stories, story],
          audit: [
            ...d.audit,
            audit(d, {
              action: 'create',
              recordType: 'story',
              recordId: id,
              recordLabel: story.title,
              changes: [
                { field: 'theme', before: null, after: themeId, valueType: 'theme' },
                { field: 'comments', before: null, after: story.commentIds.join(', '), valueType: 'list' },
                { field: 'owner', before: null, after: story.ownerId, valueType: 'person' },
              ],
            }),
          ],
        }));
        toast.success(f(T().toasts.storyCreated, { id, count: story.commentIds.length }));
        return id;
      },
      createBrief() {
        if (!guard('brief.edit')) return null;
        const d0 = cur().data;
        const id = nextId(d0.briefs.map((b) => b.id), 'BR-', 3);
        const at = nowIso();
        const pid = cur().personId;
        const brief: ProductBrief = {
          id,
          title: T().brief.newBriefTitle,
          productName: brand.pilotProductName,
          version: 1,
          status: 'draft',
          goal: '',
          problem: '',
          scope: '',
          outOfScope: '',
          stories: [],
          themeIds: [],
          pilotSiteIds: [],
          durationWeeks: 2,
          successMeasure: '',
          risks: [],
          aiDrafted: false,
          createdBy: pid,
          createdAt: at,
          updatedBy: pid,
          updatedAt: at,
          history: [{ version: 1, status: 'draft', at, by: pid }],
        };
        withData((d) => ({
          ...d,
          briefs: [...d.briefs, brief],
          audit: [
            ...d.audit,
            audit(d, {
              action: 'create',
              recordType: 'brief',
              recordId: id,
              recordLabel: briefLabel(brief),
              changes: [{ field: 'status', before: null, after: 'draft', valueType: 'approvalStatus' }],
            }),
          ],
        }));
        toast.success(f(T().toasts.briefCreated, { id }));
        return id;
      },
      saveBrief(id, patch, quiet) {
        if (!guard('brief.edit')) return false;
        const b = findBrief(id);
        if (!b) return false;
        const lock = briefLockReason(b, me().role, cur().lang);
        if (lock) {
          toast.error(lock);
          return false;
        }
        const scopeChanged =
          (patch.pilotSiteIds && patch.pilotSiteIds.join() !== b.pilotSiteIds.join()) ||
          (patch.durationWeeks !== undefined && patch.durationWeeks !== b.durationWeeks);
        if (scopeChanged && !guard('brief.pilotScope')) return false;
        const changes = diffBrief(b, patch, cur().data);
        if (!changes.length) {
          if (!quiet) toast(T().toasts.noChanges);
          return true;
        }
        withData((d) => ({
          ...d,
          briefs: d.briefs.map((x) =>
            x.id === id ? { ...x, ...patch, updatedBy: cur().personId, updatedAt: nowIso() } : x,
          ),
          audit: [
            ...d.audit,
            audit(d, { action: 'edit', recordType: 'brief', recordId: id, recordLabel: briefLabel({ ...b, ...patch }), changes }),
          ],
        }));
        if (!quiet) toast.success(f(T().toasts.briefSaved, { brief: patch.title ?? b.title, version: b.version }));
        return true;
      },
      applyAiDraft(id, patch) {
        if (!guard('brief.aiDraft')) return false;
        const b = findBrief(id);
        if (!b) return false;
        const lock = briefLockReason(b, me().role, cur().lang);
        if (lock) {
          toast.error(lock);
          return false;
        }
        const changes = diffBrief(b, patch, cur().data);
        if (!b.aiDrafted) changes.push({ field: 'aiDrafted', before: 'false', after: 'true', valueType: 'text' });
        withData((d) => ({
          ...d,
          briefs: d.briefs.map((x) =>
            x.id === id ? { ...x, ...patch, aiDrafted: true, updatedBy: cur().personId, updatedAt: nowIso() } : x,
          ),
          audit: [
            ...d.audit,
            audit(d, { action: 'aiDraft', recordType: 'brief', recordId: id, recordLabel: briefLabel(b), changes }),
          ],
        }));
        toast.success(f(T().toasts.aiApplied, { brief: b.title }));
        return true;
      },
      submitBrief(id) {
        if (!guard('brief.submit')) return false;
        const b = findBrief(id);
        if (!b) return false;
        if (b.status !== 'draft') {
          toast.error(f(T().toasts.locked, { status: T().approval[b.status].toLowerCase() }));
          return false;
        }
        const at = nowIso();
        const pid = cur().personId;
        withData((d) => ({
          ...d,
          briefs: d.briefs.map((x) =>
            x.id === id
              ? {
                  ...x,
                  status: 'submitted',
                  submittedBy: pid,
                  submittedAt: at,
                  history: [...x.history, { version: x.version, status: 'submitted', at, by: pid }],
                }
              : x,
          ),
          audit: [
            ...d.audit,
            audit(d, {
              action: 'submit',
              recordType: 'brief',
              recordId: id,
              recordLabel: briefLabel(b),
              changes: [{ field: 'status', before: 'draft', after: 'submitted', valueType: 'approvalStatus' }],
            }),
          ],
          notifications: [
            notif(d, 'briefSubmitted', { brief: b.title, version: b.version, person: me().name }, `/brief?id=${id}`),
            ...d.notifications,
          ],
        }));
        toast.success(f(T().toasts.briefSubmitted, { brief: b.title, version: b.version, approver: approverName() }));
        return true;
      },
      approveBrief(id) {
        const b = findBrief(id);
        if (!b) return false;
        const block = approvalBlockReason(b, cur().personId, me().role, cur().lang);
        if (block) {
          toast.error(block);
          return false;
        }
        const at = nowIso();
        const pid = cur().personId;
        withData((d) => ({
          ...d,
          briefs: d.briefs.map((x) =>
            x.id === id
              ? {
                  ...x,
                  status: 'approved',
                  decidedBy: pid,
                  decidedAt: at,
                  history: [...x.history, { version: x.version, status: 'approved', at, by: pid }],
                }
              : x,
          ),
          audit: [
            ...d.audit,
            audit(d, {
              action: 'approve',
              recordType: 'brief',
              recordId: id,
              recordLabel: briefLabel(b),
              changes: [{ field: 'status', before: 'submitted', after: 'approved', valueType: 'approvalStatus' }],
            }),
          ],
          notifications: [
            notif(d, 'briefApproved', { brief: b.title, version: b.version, person: me().name }, `/brief?id=${id}`),
            ...d.notifications,
          ],
        }));
        toast.success(f(T().toasts.briefApproved, { brief: b.title, version: b.version }));
        return true;
      },
      rejectBrief(id, reason) {
        const b = findBrief(id);
        if (!b || !reason.trim()) return false;
        const block = approvalBlockReason(b, cur().personId, me().role, cur().lang);
        if (block) {
          toast.error(block);
          return false;
        }
        const at = nowIso();
        const pid = cur().personId;
        const note = reason.trim();
        withData((d) => ({
          ...d,
          briefs: d.briefs.map((x) =>
            x.id === id
              ? {
                  ...x,
                  status: 'rejected',
                  decidedBy: pid,
                  decidedAt: at,
                  rejectionReason: note,
                  history: [...x.history, { version: x.version, status: 'rejected', at, by: pid, note }],
                }
              : x,
          ),
          audit: [
            ...d.audit,
            audit(d, {
              action: 'reject',
              recordType: 'brief',
              recordId: id,
              recordLabel: briefLabel(b),
              changes: [{ field: 'status', before: 'submitted', after: 'rejected', valueType: 'approvalStatus' }],
              note,
            }),
          ],
          notifications: [
            notif(d, 'briefRejected', { brief: b.title, version: b.version, person: me().name }, `/brief?id=${id}`),
            ...d.notifications,
          ],
        }));
        toast.success(f(T().toasts.briefRejected, { brief: b.title, version: b.version }));
        return true;
      },
      reviseBrief(id) {
        if (!guard('brief.edit')) return false;
        const b = findBrief(id);
        if (!b || b.status !== 'rejected') return false;
        const at = nowIso();
        const pid = cur().personId;
        const version = b.version + 1;
        withData((d) => ({
          ...d,
          briefs: d.briefs.map((x) =>
            x.id === id
              ? {
                  ...x,
                  version,
                  status: 'draft',
                  updatedBy: pid,
                  updatedAt: at,
                  submittedBy: undefined,
                  submittedAt: undefined,
                  decidedBy: undefined,
                  decidedAt: undefined,
                  rejectionReason: undefined,
                  history: [...x.history, { version, status: 'draft', at, by: pid }],
                }
              : x,
          ),
          audit: [
            ...d.audit,
            audit(d, {
              action: 'edit',
              recordType: 'brief',
              recordId: id,
              recordLabel: briefLabel({ title: b.title, version }),
              changes: [
                { field: 'version', before: String(b.version), after: String(version), valueType: 'number' },
                { field: 'status', before: 'rejected', after: 'draft', valueType: 'approvalStatus' },
              ],
            }),
          ],
        }));
        toast.success(f(T().toasts.briefRevised, { brief: b.title, version }));
        return true;
      },
      setWizard(patch) {
        commit((s) => ({ ...s, wizard: { ...s.wizard, ...patch } }));
      },
      resetWizard() {
        commit((s) => ({ ...s, wizard: emptyWizard() }));
      },
      createBooking() {
        if (!guard('booking.create')) return null;
        const w = cur().wizard;
        const d0 = cur().data;
        if (!w.buildingId || !w.category || !w.description.trim() || !w.slotDate || !w.slotPeriod) return null;
        const building = d0.buildings.find((b) => b.id === w.buildingId)!;
        const tech = assignTechnician(d0, w.buildingId, w.category);
        const id = nextId(d0.bookings.map((b) => b.id), 'BK-', 4);
        const at = nowIso();
        const pid = cur().personId;
        const booking: Booking = {
          id,
          buildingId: w.buildingId,
          category: w.category,
          description: w.description.trim(),
          photo: w.photo,
          slotDate: w.slotDate,
          slotPeriod: w.slotPeriod,
          status: 'received',
          technicianId: tech.id,
          requesterName: building.managerName,
          createdBy: pid,
          createdAt: at,
          updatedBy: pid,
          updatedAt: at,
          statusHistory: [{ status: 'received', at, by: pid }],
        };
        commit((s) => ({
          ...s,
          wizard: { ...s.wizard, step: 3, confirmedId: id },
          data: {
            ...s.data,
            bookings: [...s.data.bookings, booking],
            audit: [
              ...s.data.audit,
              audit(s.data, {
                action: 'create',
                recordType: 'booking',
                recordId: id,
                recordLabel: id,
                changes: [
                  { field: 'status', before: null, after: 'received', valueType: 'bookingStatus' },
                  { field: 'building', before: null, after: building.name, valueType: 'text' },
                  { field: 'category', before: null, after: w.category, valueType: 'category' },
                  { field: 'slot', before: null, after: `${w.slotDate} ${w.slotPeriod}`, valueType: 'text' },
                  { field: 'technician', before: null, after: tech.name, valueType: 'text' },
                ],
              }),
            ],
            notifications: [
              notif(s.data, 'bookingStatus', { bookingId: id, technician: tech.name, building: building.name }, `/booking?id=${id}`),
              ...s.data.notifications,
            ],
          },
        }));
        toast.success(f(T().toasts.bookingCreated, { id, technician: tech.name }));
        return id;
      },
      advanceBooking(id) {
        if (!guard('booking.update')) return false;
        const b = cur().data.bookings.find((x) => x.id === id);
        if (!b) return false;
        const idx = BOOKING_FLOW.indexOf(b.status);
        const next = BOOKING_FLOW[idx + 1];
        if (!next) return false;
        const at = nowIso();
        const pid = cur().personId;
        const tech = cur().data.technicians.find((x) => x.id === b.technicianId);
        const building = cur().data.buildings.find((x) => x.id === b.buildingId);
        withData((d) => ({
          ...d,
          bookings: d.bookings.map((x) =>
            x.id === id
              ? { ...x, status: next, updatedBy: pid, updatedAt: at, statusHistory: [...x.statusHistory, { status: next, at, by: pid }] }
              : x,
          ),
          audit: [
            ...d.audit,
            audit(d, {
              action: 'edit',
              recordType: 'booking',
              recordId: id,
              recordLabel: id,
              changes: [{ field: 'status', before: b.status, after: next, valueType: 'bookingStatus' }],
            }),
          ],
          notifications: [
            notif(d, 'bookingStatus', { bookingId: id, technician: tech?.name ?? '', building: building?.name ?? '' }, `/booking?id=${id}`),
            ...d.notifications,
          ],
        }));
        toast.success(f(T().toasts.bookingAdvanced, { id, status: T().bookingStatus[next] }));
        return true;
      },
      refreshIntegration(id) {
        if (!guard('integration.refresh')) return false;
        const integ = cur().data.integrations.find((x) => x.id === id);
        if (!integ) return false;
        setRefreshing((r) => (r.includes(id) ? r : [...r, id]));
        toast(f(T().toasts.integrationRefreshing, { integration: integ.name }));
        window.setTimeout(() => {
          const d0 = cur().data;
          const i0 = d0.integrations.find((x) => x.id === id);
          if (!i0) {
            setRefreshing((r) => r.filter((x) => x !== id));
            return;
          }
          const count =
            id === 'hubspot'
              ? d0.comments.length
              : id === 'jira'
                ? d0.backlog.length
                : id === 'm365'
                  ? d0.briefs.length
                  : i0.recordsSynced;
          const changes: AuditChange[] = [
            { field: 'recordsSynced', before: String(i0.recordsSynced), after: String(count), valueType: 'number' },
          ];
          if (i0.status !== 'connected')
            changes.unshift({ field: 'status', before: i0.status, after: 'connected', valueType: 'integrationStatus' });
          withData((d) => ({
            ...d,
            integrations: d.integrations.map((x) =>
              x.id === id ? { ...x, status: 'connected', lastSync: nowIso(), recordsSynced: count } : x,
            ),
            audit: [
              ...d.audit,
              audit(d, { action: 'integrationRefresh', recordType: 'integration', recordId: id, recordLabel: i0.name, changes }),
            ],
            notifications: [notif(d, 'integrationSynced', { integration: i0.name, count }, '/admin'), ...d.notifications],
          }));
          setRefreshing((r) => r.filter((x) => x !== id));
          toast.success(f(T().toasts.integrationRefreshed, { integration: i0.name, count }));
        }, 2000);
        return true;
      },
      recordExport(rows) {
        if (!guard('audit.export')) return false;
        withData((d) => ({
          ...d,
          audit: [
            ...d.audit,
            audit(d, {
              action: 'export',
              recordType: 'workspace',
              recordId: 'audit',
              recordLabel: 'audit.csv',
              changes: [{ field: 'rows', before: null, after: String(rows), valueType: 'number' }],
            }),
          ],
        }));
        toast.success(f(T().toasts.exported, { count: rows }));
        return true;
      },
    };
    return a;
  }, []);

  const person = state.data.people.find((p) => p.id === state.personId) ?? state.data.people[0];
  const value = useMemo<Ctx>(
    () => ({
      state,
      data: state.data,
      lang: state.lang,
      person,
      role: person.role,
      wizard: state.wizard,
      sidebarCollapsed: state.sidebarCollapsed,
      refreshing,
      actions,
    }),
    [state, person, refreshing, actions],
  );
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): Ctx {
  const c = useContext(WorkspaceContext);
  if (!c) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return c;
}

export function useCan(permission: Permission): { allowed: boolean; reason: string } {
  const { role, lang } = useWorkspace();
  const allowed = roleCan(role, permission);
  return { allowed, reason: allowed ? '' : getDict(lang).permissionReasons[permission] };
}

export function usePersonName() {
  const { data } = useWorkspace();
  return useCallback((id: PersonId | undefined | null) => data.people.find((p) => p.id === id)?.name ?? '', [data.people]);
}

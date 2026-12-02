import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { APP_USER_IDS, createSeed } from "@/data/seed";
import type {
  AuditAction,
  AuditChange,
  BriefContent,
  BriefVersion,
  Person,
  RecordType,
  RoleId,
  SectionCode,
  WorkspaceData,
} from "@/data/types";
import { briefDueFor, nowIso } from "@/lib/dates";
import { latestVersion, personName, uid } from "@/lib/domain";

const STORE_KEY = "kestrel-abb:workspace:v1";
const PERSON_KEY = "kestrel-abb:person";

function load(): WorkspaceData {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1 && parsed.data) return parsed.data as WorkspaceData;
    }
  } catch {
    /* fall through to seed */
  }
  return createSeed();
}

interface Actions {
  switchPerson: (id: string) => void;
  resetWorkspace: () => void;
  addNote: (accountId: string, title: string, text: string, area: "commercial" | "operational") => void;
  editNote: (id: string, text: string) => void;
  createMeeting: (m: { accountId: string; title: string; date: string; time: string; durationMin: number; location: string; preparerId: string | null }) => string;
  rescheduleMeeting: (id: string, date: string, time: string) => { before: string; after: string };
  assignPreparer: (meetingId: string, personId: string) => void;
  createTask: (t: { meetingId: string; title: string; ownerId: string; dueDate: string }) => void;
  updateTask: (id: string, t: { title: string; ownerId: string; dueDate: string }) => void;
  completeTask: (id: string) => void;
  saveBrief: (meetingId: string, content: BriefContent, sections: SectionCode[], aiAssisted: boolean) => number;
  submitBrief: (briefId: string) => void;
  approveBrief: (briefId: string) => void;
  rejectBrief: (briefId: string, reason: string) => void;
  logAiDraft: (meetingId: string, model: string) => void;
  logExport: (recordType: RecordType, label: string, format: string, rows?: number) => void;
  refreshIntegration: (id: string) => number;
  markAllRead: () => void;
  markRead: (id: string) => void;
}

interface WorkspaceCtx {
  ws: WorkspaceData;
  me: Person;
  role: RoleId | null;
  actions: Actions;
}

const Ctx = createContext<WorkspaceCtx | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [ws, setWs] = useState<WorkspaceData>(load);
  const [personId, setPersonId] = useState<string>(() => {
    const s = localStorage.getItem(PERSON_KEY);
    return s && APP_USER_IDS.includes(s) ? s : "p-ines";
  });

  useEffect(() => {
    localStorage.setItem(STORE_KEY, JSON.stringify({ version: 1, data: ws }));
  }, [ws]);

  const me = ws.people.find((p) => p.id === personId) ?? ws.people[1];
  const meRef = useRef(me);
  meRef.current = me;

  const audit = useCallback(
    (d: WorkspaceData, action: AuditAction, recordType: RecordType, recordLabel: string, changes: AuditChange[] = [], who?: Person): WorkspaceData => {
      const p = who ?? meRef.current;
      return {
        ...d,
        audit: [...d.audit, { id: uid("a"), at: nowIso(), personId: p.id, roleId: p.roleId, action, recordType, recordLabel, changes }],
      };
    },
    [],
  );

  const actions = useMemo<Actions>(() => {
    const meetingLabel = (d: WorkspaceData, meetingId: string) => {
      const m = d.meetings.find((x) => x.id === meetingId);
      const a = d.accounts.find((x) => x.id === m?.accountId);
      return `${a?.name ?? ""} · ${m?.title ?? ""}`;
    };
    return {
      switchPerson: (id) => {
        const before = meRef.current;
        setWs((d) => {
          const after = d.people.find((p) => p.id === id);
          if (!after || after.id === before.id) return d;
          return audit(d, "role_switch", "person", `${after.firstName} ${after.lastName}`, [
            { field: "person", kind: "person", before: before.id, after: after.id },
            { field: "role", kind: "role", before: before.roleId ?? "", after: after.roleId ?? "" },
          ], before);
        });
        setPersonId(id);
        localStorage.setItem(PERSON_KEY, id);
      },
      resetWorkspace: () => {
        setWs(() => audit(createSeed(), "reset", "workspace", "Workspace"));
      },
      addNote: (accountId, title, text, area) => {
        setWs((d) => {
          const acc = d.accounts.find((a) => a.id === accountId);
          const next: WorkspaceData = {
            ...d,
            evidence: [
              ...d.evidence,
              { id: uid("inote"), accountId, kind: "internal_note", system: "Internal", sourceDoc: "Internal notes", title, date: nowIso(), text, locked: false, authorId: meRef.current.id, area },
            ],
          };
          return audit(next, "create", "note", `${acc?.name ?? ""} · ${title}`);
        });
      },
      editNote: (id, text) => {
        setWs((d) => {
          const e = d.evidence.find((x) => x.id === id);
          if (!e || e.locked) return d;
          const acc = d.accounts.find((a) => a.id === e.accountId);
          const next = { ...d, evidence: d.evidence.map((x) => (x.id === id ? { ...x, text, editedBy: meRef.current.id, editedAt: nowIso() } : x)) };
          return audit(next, "edit", "note", `${acc?.name ?? ""} · ${e.title}`, [{ field: "title", kind: "text", after: e.title }]);
        });
      },
      createMeeting: (m) => {
        const id = uid("mtg");
        setWs((d) => {
          const due = briefDueFor(m.date);
          const next = { ...d, meetings: [...d.meetings, { ...m, id, ownerId: meRef.current.id, briefDueDate: due }] };
          const acc = d.accounts.find((a) => a.id === m.accountId);
          const changes: AuditChange[] = [
            { field: "meetingDate", kind: "date", after: m.date },
            { field: "briefDueDate", kind: "date", after: due },
          ];
          if (m.preparerId) changes.push({ field: "preparer", kind: "person", after: m.preparerId });
          return audit(next, "create", "meeting", `${acc?.name ?? ""} · ${m.title}`, changes);
        });
        return id;
      },
      rescheduleMeeting: (id, date, time) => {
        let res = { before: "", after: "" };
        setWs((d) => {
          const m = d.meetings.find((x) => x.id === id);
          if (!m) return d;
          const due = briefDueFor(date);
          res = { before: m.briefDueDate, after: due };
          const next = { ...d, meetings: d.meetings.map((x) => (x.id === id ? { ...x, date, time, briefDueDate: due } : x)) };
          return audit(next, "edit", "meeting", meetingLabel(d, id), [
            { field: "meetingDate", kind: "date", before: m.date, after: date },
            { field: "briefDueDate", kind: "date", before: m.briefDueDate, after: due },
          ]);
        });
        const m = ws.meetings.find((x) => x.id === id);
        return m ? { before: m.briefDueDate, after: briefDueFor(date) } : res;
      },
      assignPreparer: (meetingId, pid) => {
        setWs((d) => {
          const m = d.meetings.find((x) => x.id === meetingId);
          if (!m) return d;
          const next = { ...d, meetings: d.meetings.map((x) => (x.id === meetingId ? { ...x, preparerId: pid } : x)) };
          return audit(next, "edit", "meeting", meetingLabel(d, meetingId), [{ field: "preparer", kind: "person", before: m.preparerId ?? "", after: pid }]);
        });
      },
      createTask: (t) => {
        setWs((d) => {
          const next = { ...d, prepTasks: [...d.prepTasks, { ...t, id: uid("task"), done: false }] };
          return audit(next, "create", "prep_task", t.title, [
            { field: "owner", kind: "person", after: t.ownerId },
            { field: "dueDate", kind: "date", after: t.dueDate },
          ]);
        });
      },
      updateTask: (id, t) => {
        setWs((d) => {
          const old = d.prepTasks.find((x) => x.id === id);
          if (!old) return d;
          const changes: AuditChange[] = [];
          if (old.ownerId !== t.ownerId) changes.push({ field: "owner", kind: "person", before: old.ownerId, after: t.ownerId });
          if (old.dueDate !== t.dueDate) changes.push({ field: "dueDate", kind: "date", before: old.dueDate, after: t.dueDate });
          if (old.title !== t.title) changes.push({ field: "title", kind: "text", before: old.title, after: t.title });
          const next = { ...d, prepTasks: d.prepTasks.map((x) => (x.id === id ? { ...x, ...t } : x)) };
          return audit(next, "edit", "prep_task", t.title, changes);
        });
      },
      completeTask: (id) => {
        setWs((d) => {
          const old = d.prepTasks.find((x) => x.id === id);
          if (!old || old.done) return d;
          const next = { ...d, prepTasks: d.prepTasks.map((x) => (x.id === id ? { ...x, done: true, completedAt: nowIso() } : x)) };
          return audit(next, "complete", "prep_task", old.title, [{ field: "taskStatus", kind: "text", before: "open", after: "done" }]);
        });
      },
      saveBrief: (meetingId, content, sections, aiAssisted) => {
        const meNow = meRef.current;
        const at = nowIso();
        const existing = ws.briefs.find((b) => b.meetingId === meetingId);
        const lv = latestVersion(existing);
        const newVersionNumber = !lv ? 1 : lv.status === "draft" ? lv.version : lv.version + 1;
        setWs((d) => {
          const m = d.meetings.find((x) => x.id === meetingId);
          if (!m) return d;
          const label = meetingLabel(d, meetingId);
          const brief = d.briefs.find((b) => b.meetingId === meetingId);
          const cloned: BriefContent = JSON.parse(JSON.stringify(content));
          const sectionChanges: AuditChange[] = sections.map((s) => ({ field: "section", kind: "section", after: s }));
          if (!brief) {
            const v: BriefVersion = { version: 1, status: "draft", content: cloned, createdBy: meNow.id, createdAt: at, lastEditedBy: meNow.id, lastEditedAt: at, aiAssisted };
            const next = { ...d, briefs: [...d.briefs, { id: uid("brief"), accountId: m.accountId, meetingId, versions: [v] }] };
            return audit(next, "create", "brief", `${label} · v1`, [{ field: "status", kind: "status", after: "draft" }, ...sectionChanges]);
          }
          const last = latestVersion(brief)!;
          if (last.status === "draft") {
            const updated = { ...last, content: cloned, lastEditedBy: meNow.id, lastEditedAt: at, aiAssisted: last.aiAssisted || aiAssisted };
            const next = { ...d, briefs: d.briefs.map((b) => (b.id === brief.id ? { ...b, versions: [...b.versions.slice(0, -1), updated] } : b)) };
            return audit(next, "edit", "brief", `${label} · v${last.version}`, sectionChanges);
          }
          const v: BriefVersion = { version: last.version + 1, status: "draft", content: cloned, createdBy: meNow.id, createdAt: at, lastEditedBy: meNow.id, lastEditedAt: at, aiAssisted };
          const next = { ...d, briefs: d.briefs.map((b) => (b.id === brief.id ? { ...b, versions: [...b.versions, v] } : b)) };
          return audit(next, "create", "brief", `${label} · v${v.version}`, [
            { field: "version", kind: "text", before: `v${last.version}`, after: `v${v.version}` },
            { field: "status", kind: "status", after: "draft" },
            ...sectionChanges,
          ]);
        });
        return newVersionNumber;
      },
      submitBrief: (briefId) => {
        setWs((d) => {
          const b = d.briefs.find((x) => x.id === briefId);
          const last = latestVersion(b);
          if (!b || !last || last.status !== "draft") return d;
          const at = nowIso();
          const next = { ...d, briefs: d.briefs.map((x) => (x.id === briefId ? { ...x, versions: [...x.versions.slice(0, -1), { ...last, status: "submitted" as const, submittedBy: meRef.current.id, submittedAt: at }] } : x)) };
          return audit(next, "submit", "brief", `${meetingLabel(d, b.meetingId)} · v${last.version}`, [{ field: "status", kind: "status", before: "draft", after: "submitted" }]);
        });
      },
      approveBrief: (briefId) => {
        setWs((d) => {
          const b = d.briefs.find((x) => x.id === briefId);
          const last = latestVersion(b);
          if (!b || !last || last.status !== "submitted") return d;
          const next = { ...d, briefs: d.briefs.map((x) => (x.id === briefId ? { ...x, versions: [...x.versions.slice(0, -1), { ...last, status: "approved" as const, decidedBy: meRef.current.id, decidedAt: nowIso() }] } : x)) };
          return audit(next, "approve", "brief", `${meetingLabel(d, b.meetingId)} · v${last.version}`, [{ field: "status", kind: "status", before: "submitted", after: "approved" }]);
        });
      },
      rejectBrief: (briefId, reason) => {
        setWs((d) => {
          const b = d.briefs.find((x) => x.id === briefId);
          const last = latestVersion(b);
          if (!b || !last || last.status !== "submitted") return d;
          const next = { ...d, briefs: d.briefs.map((x) => (x.id === briefId ? { ...x, versions: [...x.versions.slice(0, -1), { ...last, status: "rejected" as const, decidedBy: meRef.current.id, decidedAt: nowIso(), rejectReason: reason }] } : x)) };
          return audit(next, "reject", "brief", `${meetingLabel(d, b.meetingId)} · v${last.version}`, [
            { field: "status", kind: "status", before: "submitted", after: "rejected" },
            { field: "reason", kind: "text", after: reason },
          ]);
        });
      },
      logAiDraft: (meetingId, model) => {
        setWs((d) => audit(d, "ai_draft", "brief", meetingLabel(d, meetingId), [{ field: "model", kind: "text", after: model }]));
      },
      logExport: (recordType, label, format, rows) => {
        setWs((d) => {
          const changes: AuditChange[] = [{ field: "format", kind: "text", after: format }];
          if (rows !== undefined) changes.push({ field: "rows", kind: "number", after: String(rows) });
          return audit(d, "export", recordType, label, changes);
        });
      },
      refreshIntegration: (id) => {
        const cur = ws.integrations.find((i) => i.id === id);
        const add = 3 + Math.floor(Math.random() * 18);
        const newCount = (cur?.records ?? 0) + add;
        setWs((d) => {
          const i = d.integrations.find((x) => x.id === id);
          if (!i) return d;
          const next = {
            ...d,
            integrations: d.integrations.map((x) => (x.id === id ? { ...x, status: "connected" as const, lastSync: nowIso(), records: x.records + add, messageKey: undefined } : x)),
          };
          return audit(next, "integration_refresh", "integration", i.name, [
            { field: "integrationStatus", kind: "integration_status", before: i.status, after: "connected" },
            { field: "records", kind: "number", before: String(i.records), after: String(i.records + add) },
          ]);
        });
        return newCount;
      },
      markAllRead: () => setWs((d) => ({ ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })) })),
      markRead: (id) => setWs((d) => ({ ...d, notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
    };
  }, [audit, ws]);

  const value = useMemo(() => ({ ws, me, role: me.roleId, actions }), [ws, me, actions]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWorkspace() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useWorkspace outside provider");
  return c;
}

export function usePersonName() {
  const { ws } = useWorkspace();
  return (id?: string | null) => personName(ws, id);
}

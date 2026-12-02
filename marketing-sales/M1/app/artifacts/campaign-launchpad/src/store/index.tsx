import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createSeed, DEFAULT_PERSON, PEOPLE } from "@/data/seed";
import { nowISO, type WeekCode } from "@/lib/clock";
import { topFive } from "@/lib/scoring";
import type {
  ActivityKind,
  AuditEntry,
  AuditValue,
  Campaign,
  IntegrationId,
  Intent,
  Lead,
  Opener,
  Outcome,
  Person,
  PersonId,
  Region,
  Scenario,
  WorkspaceState,
} from "./types";

const STATE_KEY = "kestrel-launchpad:workspace:v1";
const PERSON_KEY = "kestrel-launchpad:person:v1";

function loadState(): WorkspaceState {
  try {
    const raw = window.localStorage.getItem(STATE_KEY);
    if (raw) return JSON.parse(raw) as WorkspaceState;
  } catch {
    /* fall through to seed */
  }
  return createSeed();
}

function loadPerson(): PersonId {
  const s = window.localStorage.getItem(PERSON_KEY);
  return PEOPLE.some((p) => p.id === s) ? (s as PersonId) : DEFAULT_PERSON;
}

let seq = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

type AuditInput = Omit<AuditEntry, "id" | "at" | "personId" | "role">;

export interface NewLeadInput {
  organisation: string;
  contactName: string;
  contactEmail: string;
  pupils: number;
  region: Region;
  intent: Intent;
  viaLandingPage?: boolean;
}

interface Store {
  state: WorkspaceState;
  person: Person;
  people: Person[];
  personById: (id: string | null | undefined) => Person | undefined;
  switchPerson: (id: PersonId) => void;
  updateCampaign: (id: string, patch: Partial<Pick<Campaign, "headline" | "audience" | "offer" | "callToAction">>) => void;
  createLead: (input: NewLeadInput) => string;
  assignOwner: (leadId: string, ownerId: PersonId | null) => void;
  setNextCallDate: (leadId: string, date: string | null) => void;
  setOutcome: (leadId: string, outcome: Outcome) => void;
  recordMeeting: (leadId: string) => void;
  logActivity: (leadId: string, kind: ActivityKind, note: string) => void;
  saveScenario: (s: Omit<Scenario, "id" | "createdBy" | "createdAt">) => void;
  createPack: (week: WeekCode, campaignId: string) => void;
  savePack: (packId: string, openers: Opener[], aiLeadIds: string[]) => void;
  submitPack: (packId: string, openers: Opener[], aiLeadIds: string[]) => void;
  approvePack: (packId: string) => void;
  rejectPack: (packId: string, reason: string) => void;
  completeRefresh: (id: IntegrationId) => void;
  markAllRead: () => void;
  markRead: (id: string) => void;
  logExport: (rows: number) => void;
  resetWorkspace: () => void;
}

const Ctx = createContext<Store | null>(null);

const INTEGRATION_LABEL: Record<IntegrationId, string> = {
  hubspot: "HubSpot",
  gmail: "Gmail",
  ga: "Google Analytics",
  m365: "Microsoft 365",
  replit_ai: "Replit AI",
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WorkspaceState>(loadState);
  const [personId, setPersonId] = useState<PersonId>(loadPerson);
  const person = PEOPLE.find((p) => p.id === personId) ?? PEOPLE[1];
  const personRef = useRef(person);
  personRef.current = person;

  useEffect(() => {
    window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
  }, [state]);

  const entry = useCallback((a: AuditInput): AuditEntry => {
    const p = personRef.current;
    return { id: uid("aud"), at: nowISO(), personId: p.id, role: p.role, ...a };
  }, []);

  const mutate = useCallback(
    (fn: (s: WorkspaceState) => { next: Partial<WorkspaceState>; audit?: AuditInput[] }) => {
      setState((s) => {
        const { next, audit } = fn(s);
        const merged = { ...s, ...next };
        if (audit && audit.length) merged.audit = [...s.audit, ...audit.map(entry)];
        return merged;
      });
    },
    [entry],
  );

  const patchLead = useCallback(
    (leadId: string, fn: (l: Lead) => Lead, audit: (before: Lead) => AuditInput[]) => {
      mutate((s) => {
        const lead = s.leads.find((l) => l.id === leadId);
        if (!lead) return { next: {} };
        return { next: { leads: s.leads.map((l) => (l.id === leadId ? fn(l) : l)) }, audit: audit(lead) };
      });
    },
    [mutate],
  );

  const store = useMemo<Store>(() => {
    const leadRec = (l: Lead) => ({ recordType: "lead" as const, recordId: l.id, recordLabel: l.organisation });
    const v = (k: AuditValue["k"], val: string | null | undefined): AuditValue | null =>
      val === null || val === undefined || val === "" ? null : { k, v: val };

    return {
      state,
      person,
      people: PEOPLE,
      personById: (id) => PEOPLE.find((p) => p.id === id),
      switchPerson: (id) => {
        const prev = personRef.current;
        if (prev.id === id) return;
        const next = PEOPLE.find((p) => p.id === id)!;
        window.localStorage.setItem(PERSON_KEY, id);
        setState((s) => ({
          ...s,
          audit: [
            ...s.audit,
            {
              id: uid("aud"),
              at: nowISO(),
              personId: next.id,
              role: next.role,
              action: "role_switch",
              recordType: "person",
              recordId: next.id,
              recordLabel: `${next.firstName} ${next.lastName}`,
              before: { k: "role", v: prev.role },
              after: { k: "role", v: next.role },
            },
          ],
        }));
        setPersonId(id);
      },
      updateCampaign: (id, patch) =>
        mutate((s) => {
          const c = s.campaigns.find((x) => x.id === id);
          if (!c) return { next: {} };
          const audit: AuditInput[] = [];
          (Object.keys(patch) as (keyof typeof patch)[]).forEach((k) => {
            if (patch[k] !== undefined && patch[k] !== c[k]) {
              audit.push({
                action: "edit",
                recordType: "campaign",
                recordId: c.id,
                recordLabel: c.name,
                field: k,
                before: { k: "text", v: c[k] },
                after: { k: "text", v: patch[k] as string },
              });
            }
          });
          return { next: { campaigns: s.campaigns.map((x) => (x.id === id ? { ...x, ...patch } : x)) }, audit };
        }),
      createLead: (input) => {
        const max = state.leads.reduce((m, l) => Math.max(m, Number(l.id.replace("LD-", "")) || 0), 0);
        const id = `LD-${String(max + 1).padStart(2, "0")}`;
        const p = personRef.current;
        const at = nowISO();
        const lead: Lead = {
          id,
          campaignId: "cmp-schools",
          organisation: input.organisation,
          pupils: input.pupils,
          intent: input.intent,
          region: input.region,
          contactName: input.contactName,
          contactEmail: input.contactEmail,
          contactTitle: "",
          ownerId: null,
          nextCallDate: null,
          outcome: "not_contacted",
          importedFrom: null,
          createdBy: p.id,
          createdAt: at,
          activities: [
            {
              id: uid("act"),
              at,
              kind: input.viaLandingPage ? "form_submitted" : input.intent,
              source: input.viaLandingPage ? "Landing page" : p.id,
            },
          ],
        };
        mutate((s) => ({
          next: { leads: [...s.leads, lead] },
          audit: [{ action: "create", ...leadRec(lead), after: { k: "intent", v: input.intent } }],
        }));
        return id;
      },
      assignOwner: (leadId, ownerId) =>
        patchLead(
          leadId,
          (l) => ({ ...l, ownerId, outcome: ownerId && l.outcome === "not_contacted" ? "call_queued" : l.outcome }),
          (l) => [{ action: "owner_assigned", ...leadRec(l), field: "owner", before: v("person", l.ownerId), after: v("person", ownerId) }],
        ),
      setNextCallDate: (leadId, date) =>
        patchLead(
          leadId,
          (l) => ({ ...l, nextCallDate: date }),
          (l) => [{ action: "owner_assigned", ...leadRec(l), field: "nextCallDate", before: v("date", l.nextCallDate), after: v("date", date) }],
        ),
      setOutcome: (leadId, outcome) =>
        patchLead(
          leadId,
          (l) => ({ ...l, outcome }),
          (l) => [{ action: outcome === "meeting_booked" ? "meeting_recorded" : "edit", ...leadRec(l), field: "outcome", before: v("outcome", l.outcome), after: v("outcome", outcome) }],
        ),
      recordMeeting: (leadId) =>
        patchLead(
          leadId,
          (l) => ({
            ...l,
            outcome: "meeting_booked",
            activities: [...l.activities, { id: uid("act"), at: nowISO(), kind: "meeting_booked", source: personRef.current.id }],
          }),
          (l) => [{ action: "meeting_recorded", ...leadRec(l), field: "outcome", before: v("outcome", l.outcome), after: v("outcome", "meeting_booked") }],
        ),
      logActivity: (leadId, kind, note) =>
        patchLead(
          leadId,
          (l) => ({ ...l, activities: [...l.activities, { id: uid("act"), at: nowISO(), kind, source: personRef.current.id, note: note || undefined }] }),
          (l) => [{ action: "activity_logged", ...leadRec(l), after: v("activity", kind), note: note || undefined }],
        ),
      saveScenario: (sc) =>
        mutate((s) => {
          const scenario: Scenario = { ...sc, id: uid("scn"), createdBy: personRef.current.id, createdAt: nowISO() };
          return {
            next: { scenarios: [...s.scenarios, scenario] },
            audit: [
              {
                action: "scenario_saved",
                recordType: "scenario",
                recordId: scenario.id,
                recordLabel: scenario.name,
                after: { k: "text", v: `${scenario.annualSavings} / ${scenario.paybackMonths ?? "-"}` },
              },
            ],
          };
        }),
      createPack: (week, campaignId) =>
        mutate((s) => {
          const c = s.campaigns.find((x) => x.id === campaignId)!;
          const p = personRef.current.id;
          const at = nowISO();
          const ranked = topFive(s.leads.filter((l) => l.campaignId === campaignId));
          const pack = {
            id: `pack-${week.toLowerCase()}`,
            week,
            campaignId,
            status: "draft" as const,
            createdBy: p,
            createdAt: at,
            lastEditedBy: p,
            lastEditedAt: at,
            copy: { headline: c.headline, audience: c.audience, offer: c.offer, callToAction: c.callToAction },
            openers: ranked.map((r) => ({ leadId: r.lead.id, text: "", source: "manual" as const })),
          };
          return {
            next: { packs: [...s.packs, pack] },
            audit: [{ action: "create", recordType: "pack", recordId: pack.id, recordLabel: week, after: { k: "status", v: "draft" } }],
          };
        }),
      savePack: (packId, openers, aiLeadIds) =>
        mutate((s) => {
          const pack = s.packs.find((p) => p.id === packId);
          if (!pack) return { next: {} };
          const p = personRef.current.id;
          const status = pack.status === "rejected" ? "draft" : pack.status;
          const audit: AuditInput[] = [];
          const rec = { recordType: "pack" as const, recordId: pack.id, recordLabel: pack.week };
          openers.forEach((o) => {
            const old = pack.openers.find((x) => x.leadId === o.leadId);
            if (old && old.text !== o.text) {
              audit.push({
                action: aiLeadIds.includes(o.leadId) ? "ai_draft" : "edit",
                ...rec,
                field: o.leadId,
                before: v("text", old.text),
                after: v("text", o.text),
              });
            }
          });
          if (pack.status === "rejected") audit.push({ action: "edit", ...rec, field: "status", before: { k: "status", v: "rejected" }, after: { k: "status", v: "draft" } });
          const aiCount = aiLeadIds.length;
          return {
            next: {
              packs: s.packs.map((x) => (x.id === packId ? { ...x, openers, status, lastEditedBy: p, lastEditedAt: nowISO() } : x)),
              integrations: aiCount
                ? s.integrations.map((i) => (i.id === "replit_ai" ? { ...i, records: i.records + aiCount, lastSync: nowISO() } : i))
                : s.integrations,
            },
            audit,
          };
        }),
      submitPack: (packId, openers, aiLeadIds) => {
        store.savePack(packId, openers, aiLeadIds);
        mutate((s) => {
          const pack = s.packs.find((p) => p.id === packId)!;
          const p = personRef.current.id;
          const at = nowISO();
          return {
            next: { packs: s.packs.map((x) => (x.id === packId ? { ...x, status: "submitted", submittedBy: p, submittedAt: at, lastEditedBy: p, lastEditedAt: at } : x)) },
            audit: [{ action: "submit", recordType: "pack", recordId: pack.id, recordLabel: pack.week, before: { k: "status", v: pack.status }, after: { k: "status", v: "submitted" } }],
          };
        });
      },
      approvePack: (packId) =>
        mutate((s) => {
          const pack = s.packs.find((p) => p.id === packId)!;
          return {
            next: { packs: s.packs.map((x) => (x.id === packId ? { ...x, status: "approved", decidedBy: personRef.current.id, decidedAt: nowISO(), rejectReason: undefined } : x)) },
            audit: [{ action: "approve", recordType: "pack", recordId: pack.id, recordLabel: pack.week, before: { k: "status", v: pack.status }, after: { k: "status", v: "approved" } }],
          };
        }),
      rejectPack: (packId, reason) =>
        mutate((s) => {
          const pack = s.packs.find((p) => p.id === packId)!;
          return {
            next: { packs: s.packs.map((x) => (x.id === packId ? { ...x, status: "rejected", decidedBy: personRef.current.id, decidedAt: nowISO(), rejectReason: reason } : x)) },
            audit: [{ action: "reject", recordType: "pack", recordId: pack.id, recordLabel: pack.week, before: { k: "status", v: pack.status }, after: { k: "status", v: "rejected" }, note: reason }],
          };
        }),
      completeRefresh: (id) =>
        mutate((s) => {
          const it = s.integrations.find((i) => i.id === id)!;
          const status = id === "m365" ? "warning" : "connected";
          return {
            next: { integrations: s.integrations.map((i) => (i.id === id ? { ...i, status, lastSync: nowISO(), records: id === "hubspot" ? s.leads.length : i.records } : i)) },
            audit: [{ action: "integration_refresh", recordType: "integration", recordId: id, recordLabel: INTEGRATION_LABEL[id], before: { k: "integration_status", v: it.status }, after: { k: "integration_status", v: status } }],
          };
        }),
      markAllRead: () => setState((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
      markRead: (id) => setState((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
      logExport: (rows) =>
        mutate(() => ({ next: {}, audit: [{ action: "export", recordType: "audit", recordId: "audit-trail", recordLabel: "CSV", after: { k: "number", v: String(rows) } }] })),
      resetWorkspace: () => {
        const seed = createSeed();
        setState({ ...seed, audit: [...seed.audit, entry({ action: "reset", recordType: "workspace", recordId: "workspace", recordLabel: "Workspace" })] });
      },
    };
  }, [state, person, mutate, patchLead, entry]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore outside provider");
  return v;
}

export { INTEGRATION_LABEL };

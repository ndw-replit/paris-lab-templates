import type {
  A11yCheck, AuditEntry, Booking, Building, ChecklistRow, GapGroup, Integration, Notification,
  Pack, Participant, Person, Release, Screen, Task,
} from "./types";
import { brand } from "@/config/brand";

const mail = (local: string) => `${local}@${brand.emailDomain}`;

export const DESIGN_BRIEF = `# Design brief: Kestrel Fix booking flow
Screen 1 Choose site: list of the manager's buildings with search.
Screen 2 Describe the problem: category, free text, up to 3 photos.
Screen 3 Pick a slot: next 10 working days, morning or afternoon.
Screen 4 Confirmation: reference number, technician name, add to calendar.
Brand in the design file: teal #0F5257, amber #F2A541, rounded cards, Inter font.
Not designed yet: error states, cancelling or moving a booking, tracking the technician, accessibility notes.`;

export const people: Person[] = [
  { id: "sofia", name: "Sofia Rinaldi", role: "director", email: mail("sofia.rinaldi") },
  { id: "elise", name: "Elise Bernard", role: "designer", email: mail("elise.bernard") },
  { id: "julien", name: "Julien Perrin", role: "researcher", email: mail("julien.perrin") },
  { id: "paul", name: "Paul Girard", role: "auditor", email: mail("paul.girard") },
];

/** People who can own gaps (design + engineering team). */
export const owners: string[] = ["Elise Bernard", "Julien Perrin", "Thomas Moreau", "Nadia Haddad", "Hugo Lambert"];

export const technicians: string[] = ["Luc Faure", "Emma Laurent", "Karim Benali", "Chloe Martin"];

export const buildings: Building[] = [
  { id: "b-montclair", name: "Lycee Montclair", site: "Lyon", address: "14 rue Duguesclin, 69006 Lyon" },
  { id: "b-serenval", name: "Clinique Serenval", site: "Grenoble", address: "3 avenue Alsace-Lorraine, 38000 Grenoble" },
  { id: "b-lumen", name: "Parc Lumen", site: "Annecy", address: "27 avenue de Brogny, 74000 Annecy" },
  { id: "b-terreaux", name: "Residence Terreaux", site: "Lyon", address: "8 place des Terreaux, 69001 Lyon" },
  { id: "b-confluence", name: "Pavillon Confluence", site: "Lyon", address: "52 cours Charlemagne, 69002 Lyon" },
  { id: "b-bastille", name: "Tour Bastille", site: "Grenoble", address: "11 quai Stephane Jay, 38000 Grenoble" },
  { id: "b-fier", name: "Maison du Fier", site: "Annecy", address: "5 rue Sommeiller, 74000 Annecy" },
  { id: "b-jacquard", name: "Halle Jacquard", site: "Saint-Etienne", address: "19 rue Jacquard, 42000 Saint-Etienne" },
  { id: "b-furan", name: "College du Furan", site: "Saint-Etienne", address: "2 boulevard Karl Marx, 42100 Saint-Etienne" },
];

export const bookings: Booking[] = [
  { id: "BKG-201", buildingId: "b-montclair", category: "heating", technician: "Luc Faure", date: "2026-11-30", half: "am", status: "scheduled", description: "Radiators on the second floor stay cold since Monday; boiler shows fault E42.", photos: 2, createdAt: "2026-11-23T09:14:00.000Z", createdBy: "julien" },
  { id: "BKG-202", buildingId: "b-serenval", category: "electrical", technician: "Emma Laurent", date: "2026-11-30", half: "pm", status: "on_the_way", description: "Breaker trips in the radiology corridor when the corridor lights switch on.", photos: 1, createdAt: "2026-11-24T14:02:00.000Z", createdBy: "julien" },
  { id: "BKG-203", buildingId: "b-lumen", category: "plumbing", technician: "Luc Faure", date: "2026-12-01", half: "am", status: "received", description: "Slow leak under the sink in the ground-floor staff kitchen.", photos: 3, createdAt: "2026-11-26T10:41:00.000Z", createdBy: "julien" },
];

/** Slots blocked by technician rota (independent of bookings). */
export const blockedSlots: string[] = ["2026-12-02:am", "2026-12-03:pm", "2026-12-07:am", "2026-12-07:pm", "2026-12-09:pm", "2026-12-10:am"];

export const screens: Screen[] = [
  { id: "s1", order: 1, figmaFrame: "KFX / 01 Choose site", copy: "Which building needs a technician?", notes: "Search filters by building name and site." },
  { id: "s2", order: 2, figmaFrame: "KFX / 02 Describe problem", copy: "Tell us what is wrong", notes: "Up to 3 photos, 5 MB each." },
  { id: "s3", order: 3, figmaFrame: "KFX / 03 Pick slot", copy: "When can we come?", notes: "Next 10 working days, morning or afternoon." },
  { id: "s4", order: 4, figmaFrame: "KFX / 04 Confirmation", copy: "Your technician is booked", notes: "Reference, technician name, add to calendar." },
];

export const FLOW_VERSION = "1.0.2";

export const gapGroups: GapGroup[] = [
  { id: "errors", owner: "Elise Bernard", severity: "high", jiraKey: "KFX-112" },
  { id: "cancel_move", owner: null, severity: "high", jiraKey: "KFX-113" },
  { id: "tracking", owner: "Thomas Moreau", severity: "medium", jiraKey: "KFX-114" },
  { id: "a11y", owner: "Nadia Haddad", severity: "critical", jiraKey: "KFX-115" },
];

export const checklist: ChecklistRow[] = [
  { id: "GAP-01", screenId: "s1", groupId: "errors", severity: "medium", owner: "Elise Bernard", status: "open", errorCopy: "", evidence: "No state for a search with zero buildings." },
  { id: "GAP-02", screenId: "s1", groupId: "a11y", severity: "high", owner: "Nadia Haddad", status: "open", errorCopy: "", evidence: "Building list items have no accessible name for the site." },
  { id: "GAP-03", screenId: "s1", groupId: "tracking", severity: "low", owner: null, status: "open", errorCopy: "", evidence: "Open bookings for a building are not shown on the list." },
  { id: "GAP-04", screenId: "s2", groupId: "errors", severity: "high", owner: "Elise Bernard", status: "open", errorCopy: "", evidence: "No error for a 4th photo or a file over 5 MB." },
  { id: "GAP-05", screenId: "s2", groupId: "errors", severity: "medium", owner: null, status: "open", errorCopy: "", evidence: "Description minimum length is not communicated." },
  { id: "GAP-06", screenId: "s2", groupId: "a11y", severity: "critical", owner: "Nadia Haddad", status: "open", errorCopy: "", evidence: "Photo upload is mouse-only in the Figma prototype." },
  { id: "GAP-07", screenId: "s3", groupId: "errors", severity: "high", owner: "Elise Bernard", status: "open", errorCopy: "", evidence: "Unavailable slot looks identical to an available one." },
  { id: "GAP-08", screenId: "s3", groupId: "cancel_move", severity: "high", owner: null, status: "open", errorCopy: "", evidence: "No way to move an existing booking to another slot." },
  { id: "GAP-09", screenId: "s3", groupId: "a11y", severity: "medium", owner: "Nadia Haddad", status: "open", errorCopy: "", evidence: "Morning and afternoon are distinguished by colour only." },
  { id: "GAP-10", screenId: "s4", groupId: "cancel_move", severity: "critical", owner: "Hugo Lambert", status: "open", errorCopy: "", evidence: "No cancel action after confirmation; reason not captured." },
  { id: "GAP-11", screenId: "s4", groupId: "tracking", severity: "high", owner: "Thomas Moreau", status: "open", errorCopy: "", evidence: "No status timeline or ETA once the technician is on the way." },
  { id: "GAP-12", screenId: "s4", groupId: "tracking", severity: "medium", owner: null, status: "open", errorCopy: "", evidence: "Technician name shown without contact or arrival window." },
  { id: "GAP-13", screenId: "s4", groupId: "errors", severity: "low", owner: "Elise Bernard", status: "open", errorCopy: "", evidence: "Calendar download failure has no message." },
  { id: "GAP-14", screenId: "s4", groupId: "a11y", severity: "medium", owner: null, status: "open", errorCopy: "", evidence: "Reference number is not announced to screen readers." },
];

export const a11yChecks: A11yCheck[] = ["s1", "s2", "s3", "s4"].flatMap((screenId) =>
  (["keyboard", "labels", "contrast"] as const).map((kind) => {
    if (screenId === "s2" && kind === "keyboard") return { screenId, kind, result: "fail" as const, note: "Photo picker cannot be reached with Tab.", by: "elise" as const, at: "2026-11-25T15:20:00.000Z" };
    if (screenId === "s1" && kind === "contrast") return { screenId, kind, result: "pass" as const, note: "Teal on cream 7.9:1.", by: "elise" as const, at: "2026-11-25T15:05:00.000Z" };
    return { screenId, kind, result: "not_checked" as const, note: "", by: null, at: null };
  }),
);

export const participants: Participant[] = [
  { id: "P1", name: "Claire Dubois", building: "Lycee Montclair", site: "Lyon", session: "2026-12-01T09:30", status: "confirmed" },
  { id: "P2", name: "Mehdi Rahmani", building: "Clinique Serenval", site: "Grenoble", session: "2026-12-01T14:00", status: "confirmed" },
  { id: "P3", name: "Anne Morel", building: "Parc Lumen", site: "Annecy", session: "2026-12-03T10:00", status: "invited" },
  { id: "P4", name: "Bruno Garnier", building: "Halle Jacquard", site: "Saint-Etienne", session: "2026-12-04T11:00", status: "invited" },
  { id: "P5", name: "Isabelle Roux", building: "Tour Bastille", site: "Grenoble", session: "2026-12-08T09:00", status: "confirmed" },
  { id: "P6", name: "Nicolas Fabre", building: "Residence Terreaux", site: "Lyon", session: "2026-12-09T15:30", status: "invited" },
];

export const tasks: Task[] = [
  { key: "book", title: "Book a technician for a heating fault", scenario: "The radiators in your east wing have been cold since this morning. Use Kestrel Fix to get a technician out as soon as possible and keep a record of the booking.", successCriteria: ["Selects the right building without help", "Attaches at least one photo", "Chooses an available slot within 3 minutes", "Can state the reference number afterwards"], linkedGaps: ["errors", "a11y"] },
  { key: "reschedule_cancel", title: "Move, then cancel, a booking", scenario: "Your caretaker is off on Monday. Move the booking you just made to another day; then the fault fixes itself, so cancel it.", successCriteria: ["Finds the booking from the confirmation", "Moves it to an available slot", "Gives a cancellation reason", "Understands the booking is cancelled"], linkedGaps: ["cancel_move", "errors"] },
  { key: "track", title: "Find out when the technician arrives", scenario: "A colleague asks when the electrician will be on site. Find the answer in Kestrel Fix.", successCriteria: ["Locates the booking status", "Reads the arrival window correctly", "Knows who the technician is"], linkedGaps: ["tracking"] },
];

const snapshotOpen = checklist.map((r) => ({ rowId: r.id, screenId: r.screenId, groupId: r.groupId, severity: r.severity, status: r.status }));

export const packs: Pack[] = [
  {
    id: "pack-09", version: "v0.9", status: "rejected", flowVersion: "1.0.1",
    createdBy: "julien", createdAt: "2026-11-17T10:12:00.000Z", lastEditedBy: "julien", lastEditedAt: "2026-11-18T16:40:00.000Z",
    submittedBy: "julien", submittedAt: "2026-11-18T16:45:00.000Z", decidedBy: "sofia", decidedAt: "2026-11-19T11:02:00.000Z",
    rejectReason: "The script does not cover cancelling a booking. Add a cancellation task before sessions are booked.",
    snapshot: snapshotOpen.slice(0, 10),
    tasks: [
      { key: "book", title: "Book a technician", scenario: "Book a technician for a heating problem in your building.", successCriteria: ["Completes the booking"], linkedGaps: ["errors"] },
      { key: "reschedule_cancel", title: "Change the slot", scenario: "Change the time of your booking.", successCriteria: ["Finds the booking"], linkedGaps: [] },
      { key: "track", title: "Check the status", scenario: "Check whether the technician is coming.", successCriteria: ["Finds the status"], linkedGaps: ["tracking"] },
    ],
    participants: participants.map((p) => ({ ...p, status: "invited" as const })),
    results: {},
  },
  {
    id: "pack-10", version: "v1.0", status: "draft", flowVersion: FLOW_VERSION,
    createdBy: "julien", createdAt: "2026-11-20T09:30:00.000Z", lastEditedBy: "elise", lastEditedAt: "2026-11-26T17:12:00.000Z",
    snapshot: snapshotOpen,
    tasks,
    participants,
    results: {},
  },
];

export const integrations: Integration[] = [
  { id: "figma", status: "connected", lastSync: "2026-11-27T07:45:00.000Z", records: 4 },
  { id: "jira", status: "warning", lastSync: "2026-11-26T18:20:00.000Z", records: 14 },
  { id: "m365", status: "syncing", lastSync: "2026-11-27T08:10:00.000Z", records: 6 },
  { id: "ai", status: "connected", lastSync: "2026-11-25T11:00:00.000Z", records: 3 },
];

export const notifications: Notification[] = [
  { id: "n1", code: "booking_on_the_way", params: { ref: "BKG-202", tech: "Emma Laurent" }, at: "2026-11-27T08:05:00.000Z", read: false, href: "/booking-flow?open=BKG-202" },
  { id: "n2", code: "pack_edited", params: { version: "v1.0", name: "Elise Bernard" }, at: "2026-11-26T17:12:00.000Z", read: false, href: "/research" },
  { id: "n3", code: "jira_warning", params: { count: "14" }, at: "2026-11-26T18:20:00.000Z", read: false, href: "/admin" },
  { id: "n4", code: "pack_rejected", params: { version: "v0.9", name: "Sofia Rinaldi" }, at: "2026-11-19T11:02:00.000Z", read: true, href: "/research" },
];

export const releases: Release[] = [
  { id: "r10", name: "Kestrel Fix 1.0 - booking flow", current: true },
  { id: "r11", name: "Kestrel Fix 1.1 - planned", current: false },
];

export const auditSeed: AuditEntry[] = [
  { id: "AUD-0001", at: "2026-11-13T08:32:00.000Z", personId: "elise", role: "designer", action: "integration_refresh", recordType: "integration", recordId: "figma", recordLabel: "Figma", changes: [{ field: "records", kind: "text", before: null, after: "4" }] },
  { id: "AUD-0002", at: "2026-11-13T08:40:00.000Z", personId: "elise", role: "designer", action: "create", recordType: "flow", recordId: "flow", recordLabel: "Kestrel Fix 1.0", changes: [{ field: "flowVersion", kind: "text", before: null, after: "1.0.0" }] },
  { id: "AUD-0003", at: "2026-11-13T10:05:00.000Z", personId: "elise", role: "designer", action: "integration_refresh", recordType: "integration", recordId: "jira", recordLabel: "Jira", changes: [{ field: "records", kind: "text", before: null, after: "14" }] },
  { id: "AUD-0004", at: "2026-11-16T14:22:00.000Z", personId: "elise", role: "designer", action: "edit", recordType: "flow", recordId: "flow", recordLabel: "Kestrel Fix 1.0", changes: [{ field: "flowVersion", kind: "text", before: "1.0.0", after: "1.0.1" }] },
  { id: "AUD-0005", at: "2026-11-17T10:12:00.000Z", personId: "julien", role: "researcher", action: "create", recordType: "research_pack", recordId: "pack-09", recordLabel: "v0.9", changes: [{ field: "status", kind: "packStatus", before: null, after: "draft" }] },
  { id: "AUD-0006", at: "2026-11-18T16:45:00.000Z", personId: "julien", role: "researcher", action: "submit", recordType: "research_pack", recordId: "pack-09", recordLabel: "v0.9", changes: [{ field: "status", kind: "packStatus", before: "draft", after: "submitted" }] },
  { id: "AUD-0007", at: "2026-11-19T11:02:00.000Z", personId: "sofia", role: "director", action: "reject", recordType: "research_pack", recordId: "pack-09", recordLabel: "v0.9", changes: [{ field: "status", kind: "packStatus", before: "submitted", after: "rejected" }], note: "The script does not cover cancelling a booking. Add a cancellation task before sessions are booked." },
  { id: "AUD-0008", at: "2026-11-20T09:30:00.000Z", personId: "julien", role: "researcher", action: "create", recordType: "research_pack", recordId: "pack-10", recordLabel: "v1.0", changes: [{ field: "status", kind: "packStatus", before: null, after: "draft" }] },
  { id: "AUD-0009", at: "2026-11-23T09:14:00.000Z", personId: "julien", role: "researcher", action: "create", recordType: "booking", recordId: "BKG-201", recordLabel: "BKG-201", changes: [{ field: "status", kind: "bookingStatus", before: null, after: "scheduled" }] },
  { id: "AUD-0010", at: "2026-11-24T14:02:00.000Z", personId: "julien", role: "researcher", action: "create", recordType: "booking", recordId: "BKG-202", recordLabel: "BKG-202", changes: [{ field: "status", kind: "bookingStatus", before: null, after: "received" }] },
  { id: "AUD-0011", at: "2026-11-25T15:20:00.000Z", personId: "elise", role: "designer", action: "edit", recordType: "a11y_check", recordId: "s2:keyboard", recordLabel: "s2:keyboard", changes: [{ field: "result", kind: "checkResult", before: "not_checked", after: "fail" }] },
  { id: "AUD-0012", at: "2026-11-26T10:41:00.000Z", personId: "julien", role: "researcher", action: "create", recordType: "booking", recordId: "BKG-203", recordLabel: "BKG-203", changes: [{ field: "status", kind: "bookingStatus", before: null, after: "received" }] },
  { id: "AUD-0013", at: "2026-11-26T16:58:00.000Z", personId: "elise", role: "designer", action: "edit", recordType: "flow", recordId: "flow", recordLabel: "Kestrel Fix 1.0", changes: [{ field: "flowVersion", kind: "text", before: "1.0.1", after: "1.0.2" }] },
  { id: "AUD-0014", at: "2026-11-26T17:12:00.000Z", personId: "elise", role: "designer", action: "edit", recordType: "research_pack", recordId: "pack-10", recordLabel: "v1.0", changes: [{ field: "task:book:linkedGaps", kind: "groups", before: "errors", after: "errors, a11y" }] },
];

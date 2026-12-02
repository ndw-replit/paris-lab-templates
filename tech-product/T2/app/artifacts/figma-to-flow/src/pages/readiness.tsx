import { useEffect, useMemo, useState } from "react";
import { useSearch } from "wouter";
import { ChevronRight, ClipboardList, Contrast, RotateCcw, Type } from "lucide-react";
import { useI18n, type TKey } from "@/i18n";
import { useStore, updateRow, recordCheck, personById } from "@/store/store";
import { owners } from "@/data/seed";
import type { CheckKind, CheckResult, ChecklistRow, GapStatus, GroupId, Severity } from "@/data/types";
import { Avatar2, Badge2, EmptyState, Field, GateButton, Mono, PageHeader, Panel, ReadOnlyNotice, SortTh, useCan, useSort } from "@/components/common";
import { FixStatic } from "@/components/fix-frame";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const SEVS: Severity[] = ["low", "medium", "high", "critical"];
const STATUSES: GapStatus[] = ["open", "in_progress", "resolved"];
const GROUPS: GroupId[] = ["errors", "cancel_move", "tracking", "a11y"];
const SCREENS = ["s1", "s2", "s3", "s4"];
const KINDS: CheckKind[] = ["keyboard", "labels", "contrast"];

export default function Readiness() {
  const { t } = useI18n();
  const rows = useStore((s) => s.checklist);
  const search = useSearch();
  const [screen, setScreen] = useState("all");
  const [group, setGroup] = useState("all");
  const [status, setStatus] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);
  useEffect(() => { const o = new URLSearchParams(search).get("open"); if (o) setOpenId(o); }, [search]);
  const filtered = useMemo(() => rows.filter((r) => (screen === "all" || r.screenId === screen) && (group === "all" || r.groupId === group) && (status === "all" || r.status === status)), [rows, screen, group, status]);
  const sort = useSort(filtered, "id", {
    id: (r) => r.id, screen: (r) => r.screenId, group: (r) => GROUPS.indexOf(r.groupId), severity: (r) => SEVS.indexOf(r.severity),
    owner: (r) => r.owner ?? "~", status: (r) => STATUSES.indexOf(r.status),
  });
  const counts = STATUSES.map((s) => rows.filter((r) => r.status === s).length);
  const filterSel = (value: string, set: (v: string) => void, label: string, opts: { v: string; l: string }[], id: string) => (
    <Select value={value} onValueChange={set}>
      <SelectTrigger className="h-8 w-[170px] text-[12px]" data-testid={`filter-${id}`}><SelectValue /></SelectTrigger>
      <SelectContent><SelectItem value="all">{t("common.all")} · {label}</SelectItem>{opts.map((o) => <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>)}</SelectContent>
    </Select>
  );
  return (
    <div>
      <PageHeader title={t("ready.title")} subtitle={t("ready.subtitle")}
        actions={<div className="flex gap-1.5">{STATUSES.map((s, i) => <Badge2 key={s} code={s} label={`${t(`gap.${s}` as TKey)} · ${counts[i]}`} />)}</div>} />
      <Panel bodyClass="p-0" className="mb-4"
        title={t("common.rows", { count: filtered.length })}
        actions={
          <>
            {filterSel(screen, setScreen, t("common.screen"), SCREENS.map((s) => ({ v: s, l: t(`screen.${s}` as TKey) })), "screen")}
            {filterSel(group, setGroup, t("common.group"), GROUPS.map((g) => ({ v: g, l: t(`group.${g}` as TKey) })), "group")}
            {filterSel(status, setStatus, t("common.status"), STATUSES.map((s) => ({ v: s, l: t(`gap.${s}` as TKey) })), "status")}
          </>
        }>
        {sort.sorted.length === 0 ? (
          <EmptyState icon={<ClipboardList className="h-5 w-5" />} title={t("ready.empty")} action={<Button size="sm" variant="outline" onClick={() => { setScreen("all"); setGroup("all"); setStatus("all"); }} data-testid="button-clear-filters">{t("common.clear")}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead className="border-b bg-muted/40"><tr>
                <SortTh label={t("ready.col.id")} k="id" sort={sort} /><SortTh label={t("common.screen")} k="screen" sort={sort} />
                <SortTh label={t("common.group")} k="group" sort={sort} /><SortTh label={t("common.severity")} k="severity" sort={sort} />
                <SortTh label={t("common.owner")} k="owner" sort={sort} /><SortTh label={t("common.status")} k="status" sort={sort} />
                <th className="h-8 px-3 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t("common.evidence")}</th><th />
              </tr></thead>
              <tbody>
                {sort.sorted.map((r, i) => (
                  <tr key={r.id} onClick={() => setOpenId(r.id)} data-testid={`row-gap-${r.id}`} className="group cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-accent/10 fade-up" style={{ animationDelay: `${i * 25}ms` }}>
                    <td className="px-3 py-2"><Mono className="font-semibold text-primary">{r.id}</Mono></td>
                    <td className="whitespace-nowrap px-3 py-2">{t(`screen.${r.screenId}` as TKey)}</td>
                    <td className="px-3 py-2">{t(`group.${r.groupId}` as TKey)}</td>
                    <td className="px-3 py-2"><Badge2 code={r.severity} label={t(`sev.${r.severity}` as TKey)} /></td>
                    <td className="px-3 py-2"><span className="flex items-center gap-1.5 whitespace-nowrap"><Avatar2 name={r.owner} className="h-5 w-5 text-[9px]" /><span className={r.owner ? "" : "text-muted-foreground"}>{r.owner ?? t("common.none")}</span></span></td>
                    <td className="px-3 py-2"><Badge2 code={r.status} label={t(`gap.${r.status}` as TKey)} /></td>
                    <td className="max-w-[300px] px-3 py-2"><div className="truncate text-muted-foreground">{r.evidence || "—"}</div></td>
                    <td className="px-2"><ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <A11yPanel />
      <RowDrawer id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

function RowDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { t } = useI18n();
  const { toast } = useToast();
  const rows = useStore((s) => s.checklist);
  const r = rows.find((x) => x.id === id);
  const deny = useCan("gaps.edit");
  const ro = !!deny;
  const [form, setForm] = useState<Pick<ChecklistRow, "errorCopy" | "evidence" | "owner" | "severity" | "status"> | null>(null);
  useEffect(() => { if (r) setForm({ errorCopy: r.errorCopy, evidence: r.evidence, owner: r.owner, severity: r.severity, status: r.status }); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = () => {
    if (!r || !form) return;
    const res = updateRow(r.id, { ...form, errorCopy: form.errorCopy.trim(), evidence: form.evidence.trim() });
    if (res.ok) { toast({ title: t("ready.saved", { id: r.id }), description: `${t(`gap.${form.status}` as TKey)} · ${t(`sev.${form.severity}` as TKey)}` }); onClose(); }
    else toast({ title: t(res.error), variant: res.error === "common.noChanges" ? "default" : "destructive" });
  };
  return (
    <Sheet open={!!r} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-[460px]">
        {r && form && (
          <>
            <SheetHeader>
              <div className="flex items-center gap-2"><Badge2 code={r.status} label={t(`gap.${r.status}` as TKey)} /><span className="text-[11.5px] text-muted-foreground">{t(`screen.${r.screenId}` as TKey)}</span></div>
              <SheetTitle>{t("ready.drawerTitle", { id: r.id })}</SheetTitle>
              <SheetDescription>{t(`group.${r.groupId}` as TKey)}</SheetDescription>
            </SheetHeader>
            <div className="mt-5 space-y-4">
              <ReadOnlyNotice reason={deny} />
              <Field label={t("common.status")}>
                <div className="grid grid-cols-3 gap-1.5">
                  {STATUSES.map((s) => <button key={s} type="button" disabled={ro} onClick={() => setForm({ ...form, status: s })} data-testid={`button-status-${s}`} className={cn("rounded-md border px-2 py-1.5 text-[12px] font-medium transition-all disabled:cursor-not-allowed disabled:opacity-60", form.status === s ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/40")}>{t(`gap.${s}` as TKey)}</button>)}
                </div>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={t("common.severity")}>
                  <Select disabled={ro} value={form.severity} onValueChange={(v) => setForm({ ...form, severity: v as Severity })}>
                    <SelectTrigger data-testid="select-row-severity"><SelectValue /></SelectTrigger>
                    <SelectContent>{SEVS.map((s) => <SelectItem key={s} value={s}>{t(`sev.${s}` as TKey)}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field label={t("common.owner")}>
                  <Select disabled={ro} value={form.owner ?? "none"} onValueChange={(v) => setForm({ ...form, owner: v === "none" ? null : v })}>
                    <SelectTrigger data-testid="select-row-owner"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="none">{t("common.none")}</SelectItem>{owners.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
              </div>
              <Field label={t("field.errorCopy")} hint={t("ready.errorCopyHint")}>
                <Textarea disabled={ro} rows={3} value={form.errorCopy} onChange={(e) => setForm({ ...form, errorCopy: e.target.value })} data-testid="input-error-copy" />
              </Field>
              <Field label={t("field.evidence")} hint={t("ready.evidenceHint")}>
                <Textarea disabled={ro} rows={4} value={form.evidence} onChange={(e) => setForm({ ...form, evidence: e.target.value })} data-testid="input-evidence" />
              </Field>
            </div>
            <SheetFooter className="mt-6 gap-2">
              <Button variant="outline" onClick={onClose}>{t("common.cancel")}</Button>
              <GateButton perm="gaps.edit" onClick={save} data-testid="button-save-row">{t("common.save")}</GateButton>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function A11yPanel() {
  const { t, dateTime } = useI18n();
  const { toast } = useToast();
  const screens = useStore((s) => s.screens);
  const checks = useStore((s) => s.a11y);
  const [sel, setSel] = useState("s1");
  const [large, setLarge] = useState(false);
  const [contrast, setContrast] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, { result: CheckResult; note: string }>>({});
  const a11yDeny = useCan("a11y.edit");
  const screen = screens.find((s) => s.id === sel)!;
  const key = (k: CheckKind) => `${sel}:${k}`;
  const rec = (k: CheckKind) => {
    const c = checks.find((x) => x.screenId === sel && x.kind === k)!;
    const d = drafts[key(k)] ?? { result: c.result === "not_checked" ? "pass" : c.result, note: c.note };
    const r = recordCheck(sel, k, d.result, d.note.trim());
    if (r.ok) { toast({ title: t("ready.recorded", { check: t(`check.${k}` as TKey), result: t(`result.${d.result}` as TKey) }), description: t(`screen.${sel}` as TKey) }); setDrafts((x) => { const n = { ...x }; delete n[key(k)]; return n; }); }
    else toast({ title: t("err.generic"), description: t(r.error), variant: "destructive" });
  };
  const reopen = (k: CheckKind) => {
    const c = checks.find((x) => x.screenId === sel && x.kind === k)!;
    const r = recordCheck(sel, k, "not_checked", c.note);
    if (r.ok) toast({ title: t("ready.reopened", { check: t(`check.${k}` as TKey) }) });
    else toast({ title: t("err.generic"), description: t(r.error), variant: "destructive" });
  };
  return (
    <Panel title={t("ready.a11y")} subtitle={t("ready.a11ySubtitle")}
      actions={
        <div className="flex rounded-md border bg-muted/40 p-0.5">
          {screens.map((s) => <button key={s.id} type="button" onClick={() => setSel(s.id)} data-testid={`button-a11y-screen-${s.id}`} className={cn("rounded px-2.5 py-1 text-[11.5px] font-medium transition-colors", sel === s.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{s.order}. {t(`screen.${s.id}` as TKey)}</button>)}
        </div>
      }>
      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <div>
          <div className="mb-3 flex items-center justify-center gap-4 text-[12px]">
            <label className="flex items-center gap-2"><Type className="h-3.5 w-3.5 text-muted-foreground" />{t("ready.largeText")}<Switch checked={large} onCheckedChange={setLarge} data-testid="switch-large-text" /></label>
            <label className="flex items-center gap-2"><Contrast className="h-3.5 w-3.5 text-muted-foreground" />{t("ready.highContrast")}<Switch checked={contrast} onCheckedChange={setContrast} data-testid="switch-high-contrast" /></label>
          </div>
          <div className="origin-top scale-[0.86]"><FixStatic key={sel} screenId={sel} copy={screen.copy} largeText={large} highContrast={contrast} /></div>
        </div>
        <ul className="space-y-2.5">
          {KINDS.map((k, i) => {
            const c = checks.find((x) => x.screenId === sel && x.kind === k)!;
            const d = drafts[key(k)] ?? { result: c.result === "not_checked" ? "pass" : c.result, note: c.note };
            const setD = (p: Partial<typeof d>) => setDrafts((x) => ({ ...x, [key(k)]: { ...d, ...p } }));
            return (
              <li key={k} className="rounded-lg border bg-card p-3 fade-up" style={{ animationDelay: `${i * 50}ms` }} data-testid={`check-${sel}-${k}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2"><span className="text-[13px] font-semibold">{t(`check.${k}` as TKey)}</span><Badge2 code={c.result} label={t(`result.${c.result}` as TKey)} /></div>
                  <span className="text-[11px] text-muted-foreground">{c.by && c.at ? t("ready.byAt", { name: personById(c.by).name, date: dateTime(c.at) }) : t("ready.notYet")}</span>
                </div>
                {c.note && <p className="mt-1 text-[12px] text-muted-foreground">{c.note}</p>}
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <div className="flex rounded-md border p-0.5">
                    {(["pass", "fail"] as CheckResult[]).map((r) => <button key={r} type="button" disabled={!!a11yDeny} onClick={() => setD({ result: r })} data-testid={`button-result-${k}-${r}`} className={cn("rounded px-2.5 py-1 text-[11.5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60", d.result === r ? (r === "pass" ? "bg-emerald-700 text-white" : "bg-destructive text-destructive-foreground") : "text-muted-foreground hover:text-foreground")}>{t(`result.${r}` as TKey)}</button>)}
                  </div>
                  <Input disabled={!!a11yDeny} value={d.note} onChange={(e) => setD({ note: e.target.value })} placeholder={t("ready.noteHint")} className="h-8 min-w-[160px] flex-1 text-[12px]" data-testid={`input-note-${k}`} />
                  <GateButton perm="a11y.edit" size="sm" onClick={() => rec(k)} data-testid={`button-record-${k}`}>{t("ready.record")}</GateButton>
                  {c.result === "fail" && <GateButton perm="a11y.edit" size="sm" variant="outline" onClick={() => reopen(k)} data-testid={`button-reopen-${k}`}><RotateCcw className="h-3.5 w-3.5" />{t("ready.reopen")}</GateButton>}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Panel>
  );
}

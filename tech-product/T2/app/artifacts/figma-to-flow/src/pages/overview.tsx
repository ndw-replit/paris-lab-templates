import { useMemo, useState, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { CheckCircle2, ChevronRight, FileCheck2, Frame, Layers, ShieldAlert, ImageOff } from "lucide-react";
import { useI18n, type TKey } from "@/i18n";
import { useStore, setRelease, updateGroup } from "@/store/store";
import { releases, owners } from "@/data/seed";
import type { GroupId, Severity } from "@/data/types";
import { Avatar2, Badge2, EmptyState, Field, GateButton, PageHeader, Panel, Mono, ReadOnlyNotice, useCan } from "@/components/common";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { brand } from "@/config/brand";

const SEVS: Severity[] = ["low", "medium", "high", "critical"];

function Kpi({ label, value, hint, icon, accent, i }: { label: string; value: number; hint: string; icon: ReactNode; accent?: boolean; i: number }) {
  return (
    <div className="group relative overflow-hidden rounded-lg border border-card-border bg-card p-4 transition-transform duration-200 hover:-translate-y-0.5 fade-up" style={{ animationDelay: `${i * 60}ms` }} data-testid={`kpi-${i}`}>
      <span className={`absolute inset-x-0 top-0 h-[3px] ${accent ? "bg-accent" : "bg-primary/80"}`} />
      <div className="flex items-start justify-between">
        <span className="text-[11.5px] font-medium text-muted-foreground">{label}</span>
        <span className="text-muted-foreground/70">{icon}</span>
      </div>
      <div className="mt-2 text-[30px] font-semibold leading-none tracking-tight text-foreground tabular">{value}</div>
      <div className="mt-1.5 text-[11px] text-muted-foreground">{hint}</div>
    </div>
  );
}

export default function Overview() {
  const { t, num } = useI18n();
  const releaseId = useStore((s) => s.prefs.releaseId);
  const screens = useStore((s) => s.screens);
  const groups = useStore((s) => s.gapGroups);
  const rows = useStore((s) => s.checklist);
  const packs = useStore((s) => s.packs);
  const bookings = useStore((s) => s.bookings);
  const a11y = useStore((s) => s.a11y);
  const flowVersion = useStore((s) => s.flowVersion);
  const [openId, setOpenId] = useState<GroupId | null>(null);
  const isCurrent = releaseId === "r10";

  const stats = useMemo(() => groups.map((g) => {
    const gr = rows.filter((r) => r.groupId === g.id);
    const open = gr.filter((r) => r.status !== "resolved").length;
    return { ...g, total: gr.length, open, resolved: gr.length > 0 && open === 0, name: t(`group.${g.id}` as TKey) };
  }), [groups, rows, t]);
  const resolvedGroups = stats.filter((s) => s.resolved).length;
  const approved = packs.filter((p) => p.status === "approved").length;
  const draft = [...packs].reverse().find((p) => p.status !== "rejected") ?? packs[packs.length - 1];

  return (
    <div>
      <PageHeader
        eyebrow={brand.designFile.productName}
        title={t("overview.title")}
        subtitle={t("overview.subtitle", { company: brand.companyName, sites: brand.sites.join(", ") })}
        actions={
          <div className="flex items-center gap-2">
            <span className="text-[11.5px] text-muted-foreground">{t("overview.release")}</span>
            <Select value={releaseId} onValueChange={setRelease}>
              <SelectTrigger className="h-8 w-[260px] bg-card text-[12.5px]" data-testid="select-release"><SelectValue /></SelectTrigger>
              <SelectContent>
                {releases.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}{r.current ? ` · ${t("overview.current")}` : ""}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        }
      />
      {!isCurrent ? (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi i={0} label={t("overview.kpi.screens")} value={0} hint={t("overview.kpi.screensHint")} icon={<Frame className="h-4 w-4" />} />
            <Kpi i={1} label={t("overview.kpi.groups")} value={0} hint={t("overview.kpi.groupsHint")} icon={<Layers className="h-4 w-4" />} />
            <Kpi i={2} label={t("overview.kpi.resolved")} value={0} hint={t("overview.kpi.resolvedHint")} icon={<CheckCircle2 className="h-4 w-4" />} />
            <Kpi i={3} label={t("overview.kpi.approved")} value={0} hint={t("overview.kpi.approvedHint")} icon={<FileCheck2 className="h-4 w-4" />} accent />
          </div>
          <Panel>
            <EmptyState icon={<ImageOff className="h-5 w-5" />} title={t("overview.emptyTitle")} body={t("overview.emptyBody")}
              action={<Button size="sm" onClick={() => setRelease("r10")} data-testid="button-back-current">{t("overview.emptyAction")}</Button>} />
          </Panel>
        </>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi i={0} label={t("overview.kpi.screens")} value={screens.length} hint={t("overview.kpi.screensHint")} icon={<Frame className="h-4 w-4" />} />
            <Kpi i={1} label={t("overview.kpi.groups")} value={groups.length} hint={t("overview.kpi.groupsHint")} icon={<Layers className="h-4 w-4" />} />
            <Kpi i={2} label={t("overview.kpi.resolved")} value={resolvedGroups} hint={t("overview.kpi.resolvedHint")} icon={<CheckCircle2 className="h-4 w-4" />} />
            <Kpi i={3} label={t("overview.kpi.approved")} value={approved} hint={t("overview.kpi.approvedHint")} icon={<FileCheck2 className="h-4 w-4" />} accent />
          </div>
          <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
            <Panel title={t("overview.chart.title")} subtitle={t("overview.chart.subtitle")}>
              <div className="h-[230px]" data-testid="chart-open-gaps">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
                    <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="name" width={170} tick={{ fontSize: 11.5, fill: "hsl(var(--foreground))" }} axisLine={false} tickLine={false} />
                    <RTooltip cursor={{ fill: "hsl(var(--muted))" }} contentStyle={{ fontSize: 12, borderRadius: 6, border: "1px solid hsl(var(--border))", background: "hsl(var(--popover))" }} formatter={(v: number) => [num(v), t("gap.open")]} />
                    <Bar dataKey="open" radius={[0, 4, 4, 0]} barSize={20} cursor="pointer" onClick={(d: { id?: GroupId }) => d.id && setOpenId(d.id)}>
                      {stats.map((s) => <Cell key={s.id} fill={s.severity === "critical" ? "hsl(var(--chart-2))" : "hsl(var(--chart-1))"} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
            <Panel title={t("overview.groups.title")} bodyClass="p-0">
              <ul className="divide-y divide-border/70">
                {stats.map((s, i) => (
                  <li key={s.id} className="fade-up" style={{ animationDelay: `${i * 50}ms` }}>
                    <button type="button" onClick={() => setOpenId(s.id)} data-testid={`row-group-${s.id}`} className="group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50">
                      <Avatar2 name={s.owner} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium">{s.name}</span>
                        <span className="text-[11.5px] text-muted-foreground"><Mono>{s.jiraKey}</Mono> · {s.owner ?? t("common.none")} · {t("overview.groups.rows", { open: s.open, total: s.total })}</span>
                      </span>
                      <Badge2 code={s.severity} label={t(`sev.${s.severity}` as TKey)} />
                      <Badge2 code={s.resolved ? "resolved" : "open"} label={t(s.resolved ? "gap.resolved" : "gap.open")} />
                      <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
          <Panel className="mt-4" title={t("overview.next.title")} bodyClass="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label={t("overview.next.flow")} value={<Mono className="text-[15px]">{flowVersion}</Mono>} href="/booking-flow" />
            <Stat label={t("overview.next.pack")} value={<span className="flex items-center gap-2">{draft.version}<Badge2 code={draft.status} label={t(`pack.${draft.status}` as TKey)} /></span>} href="/research" />
            <Stat label={t("overview.next.bookings")} value={num(bookings.filter((b) => b.status !== "cancelled" && b.status !== "completed").length)} href="/booking-flow" />
            <Stat label={t("overview.next.checks")} value={`${a11y.filter((c) => c.result === "pass").length} / ${a11y.length}`} href="/readiness" icon={<ShieldAlert className="h-3.5 w-3.5" />} />
          </Panel>
        </>
      )}
      <GroupDrawer id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

function Stat({ label, value, href, icon }: { label: string; value: ReactNode; href: string; icon?: ReactNode }) {
  return (
    <Link href={href} className="group block rounded-md border border-transparent p-2 transition-colors hover:border-border hover:bg-muted/40" data-testid={`link-stat-${href.slice(1)}`}>
      <div className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">{icon}{label}</div>
      <div className="mt-1 text-[17px] font-semibold tabular">{value}</div>
    </Link>
  );
}

function GroupDrawer({ id, onClose }: { id: GroupId | null; onClose: () => void }) {
  const { t } = useI18n();
  const { toast } = useToast();
  const groups = useStore((s) => s.gapGroups);
  const rows = useStore((s) => s.checklist);
  const g = groups.find((x) => x.id === id);
  const deny = useCan("gaps.edit");
  const [owner, setOwner] = useState<string>("none");
  const [sev, setSev] = useState<Severity>("medium");
  const [lastId, setLastId] = useState<string | null>(null);
  if (g && lastId !== g.id) { setLastId(g.id); setOwner(g.owner ?? "none"); setSev(g.severity); }
  const save = () => {
    if (!g) return;
    const r = updateGroup(g.id, { owner: owner === "none" ? null : owner, severity: sev });
    if (r.ok) { toast({ title: t("overview.drawer.saved"), description: t(`group.${g.id}` as TKey) }); onClose(); }
    else toast({ title: t(r.error), variant: r.error === "common.noChanges" ? "default" : "destructive" });
  };
  return (
    <Sheet open={!!g} onOpenChange={(o) => { if (!o) { onClose(); setLastId(null); } }}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-[440px]">
        {g && (
          <>
            <SheetHeader>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t("overview.drawer.title")} · <Mono>{g.jiraKey}</Mono></div>
              <SheetTitle>{t(`group.${g.id}` as TKey)}</SheetTitle>
              <SheetDescription>{t("overview.groups.rows", { open: rows.filter((r) => r.groupId === g.id && r.status !== "resolved").length, total: rows.filter((r) => r.groupId === g.id).length })}</SheetDescription>
            </SheetHeader>
            <div className="mt-5 space-y-4">
              <ReadOnlyNotice reason={deny} />
              <Field label={t("common.owner")}>
                <Select value={owner} onValueChange={setOwner} disabled={!!deny}>
                  <SelectTrigger data-testid="select-group-owner"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{t("common.none")}</SelectItem>
                    {owners.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label={t("common.severity")}>
                <div className="grid grid-cols-4 gap-1.5">
                  {SEVS.map((s) => (
                    <button key={s} type="button" disabled={!!deny} onClick={() => setSev(s)} data-testid={`button-sev-${s}`}
                      className={`rounded-md border px-2 py-1.5 text-[12px] font-medium transition-all ${sev === s ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/40"} disabled:cursor-not-allowed disabled:opacity-60`}>{t(`sev.${s}` as TKey)}</button>
                  ))}
                </div>
              </Field>
              <div>
                <div className="mb-1.5 text-[11.5px] font-medium text-muted-foreground">{t("overview.drawer.rows")}</div>
                <ul className="divide-y rounded-md border">
                  {rows.filter((r) => r.groupId === g.id).map((r) => (
                    <li key={r.id} className="flex items-center gap-2 px-3 py-2 text-[12px]">
                      <Mono className="text-muted-foreground">{r.id}</Mono>
                      <span className="min-w-0 flex-1 truncate">{t(`screen.${r.screenId}` as TKey)}</span>
                      <Badge2 code={r.status} label={t(`gap.${r.status}` as TKey)} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <SheetFooter className="mt-6 gap-2">
              <Button variant="outline" onClick={onClose} data-testid="button-group-cancel">{t("common.cancel")}</Button>
              <GateButton perm="gaps.edit" onClick={save} data-testid="button-group-save">{t("common.save")}</GateButton>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

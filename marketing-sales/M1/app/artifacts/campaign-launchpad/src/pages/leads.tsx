import { useEffect, useMemo, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, EmptyState, Gate, IntentTag, LeadId, OutcomeBadge, PageHeader, Panel } from "@/components/common";
import { useScoreReason, OWNER_CANDIDATES } from "@/components/lead-controls";
import { LeadDrawer } from "@/components/lead-drawer";
import { NewLeadDialog, REGIONS } from "@/components/new-lead-form";
import { useI18n } from "@/i18n";
import type { TKey } from "@/i18n/translations";
import { useStore } from "@/store";
import { can } from "@/lib/permissions";
import { INTENTS, rankLeads, type RankedLead } from "@/lib/scoring";
import { ArrowDown, ArrowUp, ArrowUpDown, Plus, SearchX } from "lucide-react";
import { cn } from "@/lib/utils";

type SortKey = "id" | "organisation" | "pupils" | "intent" | "region" | "score" | "owner" | "nextCall" | "outcome";

export default function Leads() {
  const { state, person, personById } = useStore();
  const { t, num, date } = useI18n();
  const reason = useScoreReason();
  const search = useSearch();
  const [, navigate] = useLocation();
  const [openId, setOpenId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [q, setQ] = useState("");
  const [region, setRegion] = useState("all");
  const [intent, setIntent] = useState("all");
  const [owner, setOwner] = useState("all");
  const [unassigned, setUnassigned] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "score", dir: -1 });
  const createPerm = can(person, "create_lead");

  useEffect(() => {
    const id = new URLSearchParams(search).get("lead");
    if (id) setOpenId(id);
  }, [search]);

  const ranked = useMemo(() => rankLeads(state.leads.filter((l) => l.campaignId === "cmp-schools")), [state.leads]);
  const rows = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const f = ranked.filter(({ lead: l }) =>
      (region === "all" || l.region === region) &&
      (intent === "all" || l.intent === intent) &&
      (owner === "all" || l.ownerId === owner) &&
      (!unassigned || !l.ownerId) &&
      (!ql || `${l.id} ${l.organisation} ${l.contactName}`.toLowerCase().includes(ql)),
    );
    const val = (r: RankedLead): string | number => {
      const l = r.lead;
      switch (sort.key) {
        case "id": return l.id;
        case "organisation": return l.organisation;
        case "pupils": return l.pupils;
        case "intent": return r.intent;
        case "region": return l.region;
        case "score": return r.total;
        case "owner": return l.ownerId ? personById(l.ownerId)!.lastName : "\uffff";
        case "nextCall": return l.nextCallDate ?? "\uffff";
        case "outcome": return l.outcome;
      }
    };
    return [...f].sort((a, b) => {
      const va = val(a), vb = val(b);
      const c = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb));
      return c * sort.dir || a.lead.id.localeCompare(b.lead.id);
    });
  }, [ranked, q, region, intent, owner, unassigned, sort, personById]);

  const filtered = region !== "all" || intent !== "all" || owner !== "all" || unassigned || q;
  const clear = () => { setRegion("all"); setIntent("all"); setOwner("all"); setUnassigned(false); setQ(""); };
  const close = () => { setOpenId(null); if (search) navigate("/leads", { replace: true }); };

  const Th = ({ k, label, right }: { k: SortKey; label: TKey; right?: boolean }) => (
    <th className={cn("whitespace-nowrap px-2 py-2.5 font-medium", right && "text-right")}>
      <button className={cn("inline-flex items-center gap-1 hover:text-foreground", sort.key === k && "text-foreground")} onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? (s.dir === 1 ? -1 : 1) : k === "score" || k === "pupils" ? -1 : 1 }))} data-testid={`sort-${k}`}>
        {t(label)}
        {sort.key === k ? (sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : <ArrowUpDown className="h-3 w-3 opacity-40" />}
      </button>
    </th>
  );

  return (
    <div>
      <PageHeader
        eyebrow={t("leads.eyebrow")}
        title={t("nav.leads")}
        description={t("leads.description")}
        actions={
          <Gate result={createPerm}>
            <Button disabled={!createPerm.ok} onClick={() => setNewOpen(true)} data-testid="button-new-lead"><Plus /> {t("leads.new")}</Button>
          </Gate>
        }
      />
      <Panel className="rise">
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("leads.filterSearch")} className="h-8 w-[220px] text-sm" data-testid="input-filter-search" />
          <Select value={region} onValueChange={setRegion}>
            <SelectTrigger className="h-8 w-[150px] text-xs" data-testid="filter-region"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">{t("filter.allRegions")}</SelectItem>{REGIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={intent} onValueChange={setIntent}>
            <SelectTrigger className="h-8 w-[180px] text-xs" data-testid="filter-intent"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">{t("filter.allIntents")}</SelectItem>{INTENTS.map((i) => <SelectItem key={i} value={i}>{t(`intent.${i}`)}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={owner} onValueChange={setOwner}>
            <SelectTrigger className="h-8 w-[160px] text-xs" data-testid="filter-owner"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">{t("filter.allOwners")}</SelectItem>{OWNER_CANDIDATES.map((id) => { const p = personById(id)!; return <SelectItem key={id} value={id}>{p.firstName} {p.lastName}</SelectItem>; })}</SelectContent>
          </Select>
          <div className="flex items-center gap-2 pl-1">
            <Switch id="unassigned" checked={unassigned} onCheckedChange={setUnassigned} data-testid="toggle-unassigned" />
            <Label htmlFor="unassigned" className="text-xs">{t("filter.unassignedOnly")}</Label>
          </div>
          {filtered && <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={clear} data-testid="button-clear-filters">{t("filter.clear")}</Button>}
          <span className="ml-auto text-xs text-muted-foreground tnum" data-testid="text-result-count">{t("leads.resultCount", { n: rows.length, total: ranked.length })}</span>
        </div>
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm min-[1400px]:min-w-[1120px]" data-testid="table-leads">
              <thead className="bg-secondary/40">
                <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <Th k="id" label="leads.col.id" />
                  <Th k="organisation" label="leads.col.organisation" />
                  <Th k="pupils" label="leads.col.pupils" right />
                  <Th k="intent" label="leads.col.lastAction" />
                  <Th k="region" label="leads.col.region" />
                  <Th k="score" label="leads.col.score" right />
                  <th className="hidden px-2 py-2.5 font-medium min-[1400px]:table-cell">{t("leads.col.reason")}</th>
                  <Th k="owner" label="leads.col.owner" />
                  <Th k="nextCall" label="leads.col.nextCall" />
                  <Th k="outcome" label="leads.col.outcome" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const l = r.lead;
                  const o = personById(l.ownerId);
                  return (
                    <tr key={l.id} onClick={() => setOpenId(l.id)} className="rise cursor-pointer border-b transition-colors last:border-0 hover:bg-accent/10" style={{ animationDelay: `${Math.min(i, 20) * 18}ms` }} data-testid={`row-lead-${l.id}`}>
                      <td className="px-2 py-2.5"><LeadId id={l.id} /></td>
                      <td className="min-w-[170px] px-2 py-2.5 font-medium">{l.organisation}</td>
                      <td className="px-2 py-2.5 text-right tnum">{num(l.pupils, 0)}</td>
                      <td className="px-2 py-2.5"><IntentTag intent={l.intent} /></td>
                      <td className="whitespace-nowrap px-2 py-2.5 text-muted-foreground">{l.region}</td>
                      <td className="px-2 py-2.5 text-right" title={reason(l)}>
                        <span className={cn("inline-block min-w-[44px] rounded px-1.5 py-0.5 text-right font-semibold tnum", r.rank <= 5 && "bg-accent/35")} data-testid={`score-${l.id}`}>{num(r.total)}</span>
                      </td>
                      <td className="hidden min-w-[170px] max-w-[210px] px-2 py-2.5 text-[11px] leading-snug text-muted-foreground min-[1400px]:table-cell">{reason(l)}</td>
                      <td className="px-2 py-2.5">{o ? <span className="flex items-center gap-1.5 whitespace-nowrap"><Avatar person={o} size="xs" />{o.firstName} {o.lastName}</span> : <span className="text-xs text-muted-foreground">{t("common.unassigned")}</span>}</td>
                      <td className="px-2 py-2.5 tnum text-xs whitespace-nowrap">{l.nextCallDate ? date(l.nextCallDate) : <span className="text-muted-foreground">-</span>}</td>
                      <td className="px-2 py-2.5"><OutcomeBadge outcome={l.outcome} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={SearchX} title={t("leads.emptyTitle")} body={t("leads.emptyBody")} action={<Button variant="outline" size="sm" onClick={clear}>{t("filter.clear")}</Button>} testId="empty-leads" />
        )}
      </Panel>
      <LeadDrawer leadId={openId} onClose={close} />
      <NewLeadDialog open={newOpen} onOpenChange={setNewOpen} onCreated={(id) => setOpenId(id)} />
    </div>
  );
}

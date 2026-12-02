import { useMemo, useState } from "react";
import { AlertTriangle, FilterX, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChannelTag, EmptyState, NativeSelect, PageHeader, Panel, PriorityTag, ScopeLabel, SortHead, StatusBadge, WaitCell } from "@/components/kit";
import { useTicketParam } from "@/components/ticket-drawer";
import { useI18n } from "@/i18n";
import { useStore } from "@/lib/store";
import { isRisk, type Ticket } from "@/data/seed";
import { cn } from "@/lib/utils";

type Col = "default" | "id" | "channel" | "category" | "subject" | "waitingHours" | "priority" | "owner" | "reply";

export default function Tickets() {
  const { t } = useI18n();
  const { state } = useStore();
  const { open, id: openId } = useTicketParam();
  const [q, setQ] = useState("");
  const [channel, setChannel] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [over4, setOver4] = useState(false);
  const [sort, setSort] = useState<{ col: Col; dir: "asc" | "desc" }>({ col: "default", dir: "desc" });
  const categories = useMemo(() => [...new Set(state.tickets.map((x) => x.category))].sort(), [state.tickets]);

  const rows = useMemo(() => {
    const ql = q.toLowerCase();
    const f = state.tickets.filter((x) =>
      (!channel || x.channel === channel) && (!category || x.category === category) && (!status || x.reply.status === status) &&
      (!over4 || isRisk(x)) && (!ql || `${x.id} ${x.subject} ${x.customer} ${x.site}`.toLowerCase().includes(ql)));
    const val = (x: Ticket): string | number => {
      switch (sort.col) {
        case "waitingHours": return x.waitingHours;
        case "owner": return x.owner ?? "~";
        case "reply": return x.reply.status;
        case "priority": return x.priority;
        case "id": case "channel": case "category": case "subject": return x[sort.col];
        default: return 0;
      }
    };
    return f.sort((a, b) => {
      if (sort.col === "default") return Number(isRisk(b)) - Number(isRisk(a)) || b.waitingHours - a.waitingHours || a.id.localeCompare(b.id);
      const va = val(a), vb = val(b);
      const c = typeof va === "number" ? va - (vb as number) : String(va).localeCompare(String(vb));
      return sort.dir === "asc" ? c : -c;
    });
  }, [state.tickets, q, channel, category, status, over4, sort]);
  const toggleSort = (col: Col) => setSort((s) => (s.col === col ? { col, dir: s.dir === "asc" ? "desc" : "asc" } : { col, dir: col === "waitingHours" ? "desc" : "asc" }));
  const filtered = q || channel || category || status || over4;
  const clear = () => { setQ(""); setChannel(""); setCategory(""); setStatus(""); setOver4(false); };

  const cols: [Col, string, string?][] = [["id", t("tk.id"), "w-24"], ["channel", t("tk.channel")], ["category", t("tk.category")], ["subject", t("tk.subject")], ["waitingHours", t("tk.waiting")], ["priority", t("tk.priority")], ["owner", t("tk.owner")], ["reply", t("tk.reply")]];

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader title={t("tk.title")} subtitle={t("tk.subtitle")} eyebrow={<ScopeLabel>{t("scope.retained")}</ScopeLabel>} />
      <Panel className="rise">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input data-testid="input-filter-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("tk.searchPh")}
              className="h-8 w-60 rounded-md border border-input bg-card pl-8 pr-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-ring/30" />
          </div>
          <NativeSelect data-testid="select-filter-channel" value={channel} onChange={(e) => setChannel(e.target.value)} className="w-36">
            <option value="">{t("tk.allChannels")}</option>
            {(["portal", "email", "phone"] as const).map((c) => <option key={c} value={c}>{t(`channel.${c}`)}</option>)}
          </NativeSelect>
          <NativeSelect data-testid="select-filter-category" value={category} onChange={(e) => setCategory(e.target.value)} className="w-44">
            <option value="">{t("tk.allCategories")}</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </NativeSelect>
          <NativeSelect data-testid="select-filter-status" value={status} onChange={(e) => setStatus(e.target.value)} className="w-48">
            <option value="">{t("tk.allStatuses")}</option>
            {(["draft", "submitted", "approved", "rejected"] as const).map((c) => <option key={c} value={c}>{t(`status.${c}`)}</option>)}
          </NativeSelect>
          <button data-testid="toggle-over4" onClick={() => setOver4((v) => !v)}
            className={cn("inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[12.5px] font-medium transition-all",
              over4 ? "border-[hsl(12_60%_60%)] bg-[hsl(12_70%_95%)] text-[hsl(12_60%_38%)]" : "border-input bg-card text-muted-foreground hover:text-foreground")}>
            <AlertTriangle className="h-3.5 w-3.5" />{t("tk.over4")}
          </button>
          {filtered && <Button variant="ghost" size="sm" onClick={clear} data-testid="button-clear-filters"><FilterX className="h-3.5 w-3.5" />{t("common.clear")}</Button>}
          <div className="ml-auto text-[11.5px] text-muted-foreground tnum">{t("scope.filtered", { n: rows.length })}</div>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={FilterX} title={t("tk.emptyTitle")} body={t("tk.emptyBody")} action={<Button variant="outline" size="sm" onClick={clear}>{t("common.clear")}</Button>} />
        ) : (
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full min-w-[980px] text-[13px]">
              <thead className="bg-muted/80 text-[11.5px] text-muted-foreground">
                <tr>{cols.map(([c, label, cls]) => <SortHead key={c} label={label} className={cls} active={sort.col === c} dir={sort.dir} onClick={() => toggleSort(c)} />)}</tr>
              </thead>
              <tbody>
                {rows.map((x) => (
                  <tr key={x.id} data-testid={`row-ticket-${x.id}`} onClick={() => open(x.id)}
                    className={cn("group cursor-pointer border-b border-border/70 transition-colors last:border-0 hover:bg-[hsl(var(--brand-accent-soft))]/40", openId === x.id && "bg-[hsl(var(--brand-accent-soft))]/60")}>
                    <td className="relative px-3 py-2 font-mono text-[12px] font-semibold text-primary">
                      {isRisk(x) && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[hsl(var(--chart-4))]" />}{x.id}
                    </td>
                    <td className="px-3 py-2"><ChannelTag channel={x.channel} /></td>
                    <td className="px-3 py-2 text-muted-foreground">{x.category}</td>
                    <td className="px-3 py-2"><div className="max-w-[320px] truncate font-medium">{x.subject}</div><div className="text-[11.5px] text-muted-foreground">{x.customer} · {x.site}</div></td>
                    <td className="px-3 py-2"><WaitCell hours={x.waitingHours} /></td>
                    <td className="px-3 py-2"><PriorityTag priority={x.priority} /></td>
                    <td className="px-3 py-2 text-[12.5px]">{x.owner ?? <span className="text-muted-foreground">{t("common.unassigned")}</span>}</td>
                    <td className="px-3 py-2"><StatusBadge status={x.reply.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

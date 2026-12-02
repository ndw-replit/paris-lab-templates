import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useWorkspace } from '@/store/workspace';
import { CRITERIA, convById, personById, type PersonId, type Review } from '@/data/seed';
import { check } from '@/lib/permissions';
import { totalOf } from '@/lib/review-utils';
import { FlagChips, Initials, PriorityBadge, ScoreCell, StatusBadge } from '@/components/common';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import type { TKey } from '@/i18n/translations';

type SortKey = 'id' | 'agent' | 'reviewer' | 'total' | 'status' | 'date' | `c_${string}`;
const STATUS_ORDER = { draft: 0, rejected: 1, submitted: 2, approved: 3 };

export function OwnerSelect({ review }: { review: Review }) {
  const { t, person, assignOwner } = useWorkspace();
  const c = check(person, 'assign_owner', t);
  const sel = (
    <Select
      value={review.reviewer}
      disabled={!c.allowed}
      onValueChange={(v) => {
        assignOwner(review.id, v as PersonId);
        toast({ title: t('toast_owner'), description: t('toast_owner_desc', { id: review.id, name: personById(v as PersonId).name }) });
      }}
    >
      <SelectTrigger className="h-7 w-[158px] border-transparent bg-transparent px-2 text-[12.5px] hover:border-border data-[disabled]:opacity-100" data-testid={`select-owner-${review.id}`} onClick={(e) => e.stopPropagation()}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent onClick={(e) => e.stopPropagation()}>
        {(['camille', 'julien'] as PersonId[]).map((p) => (
          <SelectItem key={p} value={p}>
            <span className="flex items-center gap-2"><Initials name={personById(p).name} className="h-5 w-5 text-[9px]" />{personById(p).name}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
  if (c.allowed) return <div onClick={(e) => e.stopPropagation()}>{sel}</div>;
  return (
    <Tooltip>
      <TooltipTrigger asChild><span tabIndex={0} className="inline-flex cursor-not-allowed" onClick={(e) => e.stopPropagation()}>{sel}</span></TooltipTrigger>
      <TooltipContent>{c.reason}</TooltipContent>
    </Tooltip>
  );
}

export function ReviewTable({ reviews, onOpen, showScores = true, compactFlags = false }: { reviews: Review[]; onOpen: (id: string) => void; showScores?: boolean; compactFlags?: boolean }) {
  const { t, fmtDate } = useWorkspace();
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: 'id', dir: 1 });
  const rows = useMemo(() => {
    const val = (r: Review): string | number => {
      switch (sort.k) {
        case 'id': return r.id;
        case 'agent': return r.agent;
        case 'reviewer': return personById(r.reviewer).name;
        case 'total': return totalOf(r.scores) ?? -1;
        case 'status': return STATUS_ORDER[r.status];
        case 'date': return convById(r.id).receivedAt;
        default: return r.scores[sort.k.slice(2) as keyof Review['scores']]?.score ?? -1;
      }
    };
    return [...reviews].sort((a, b) => {
      const x = val(a), y = val(b);
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
    });
  }, [reviews, sort]);

  const Th = ({ k, children, className }: { k: SortKey; children: React.ReactNode; className?: string }) => {
    const active = sort.k === k;
    return (
      <th className={cn('whitespace-nowrap px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground', className)}>
        <button
          className={cn('inline-flex items-center gap-1 transition-colors hover:text-foreground', active && 'text-foreground')}
          onClick={() => setSort((s) => ({ k, dir: s.k === k ? ((s.dir * -1) as 1 | -1) : 1 }))}
          data-testid={`sort-${k}`}
        >
          {children}
          {active ? (sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : <ArrowUpDown className="h-3 w-3 opacity-40" />}
        </button>
      </th>
    );
  };

  return (
    <div className="overflow-x-auto scroll-thin">
      <table className="w-full border-collapse text-[13px]">
        <thead className="border-b border-border bg-secondary/40">
          <tr>
            <Th k="id">{t('col_conversation')}</Th>
            <Th k="date">{t('col_date')}</Th>
            <Th k="agent">{t('col_agent')}</Th>
            <Th k="reviewer">{t('col_reviewer')}</Th>
            {showScores && CRITERIA.map((c) => (
              <Th key={c} k={`c_${c}`} className="text-center">
                <Tooltip><TooltipTrigger asChild><span>{t(`critshort_${c}` as TKey)}</span></TooltipTrigger><TooltipContent>{t(`crit_${c}`)}</TooltipContent></Tooltip>
              </Th>
            ))}
            <Th k="total">{t('col_total')}</Th>
            <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('col_flags')}</th>
            <Th k="status">{t('col_status')}</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const total = totalOf(r.scores);
            const conv = convById(r.id);
            return (
              <tr key={r.id} onClick={() => onOpen(r.id)} data-testid={`row-review-${r.id}`} className="group cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-accent/10">
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-primary tnum group-hover:underline">{r.id}</span>
                    {r.priority && <PriorityBadge />}
                  </div>
                  <div className="max-w-[220px] truncate text-[11.5px] text-muted-foreground">“{conv.turns[0].text}”</div>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-[12px] text-muted-foreground tnum">{fmtDate(conv.receivedAt, { day: 'numeric', month: 'short' })} · {t(`channel_${conv.channel}`)}</td>
                <td className="whitespace-nowrap px-3 py-2.5">
                  <div className="flex items-center gap-2"><Initials name={r.agent} />{r.agent}</div>
                </td>
                <td className="px-3 py-1.5"><OwnerSelect review={r} /></td>
                {showScores && CRITERIA.map((c) => <td key={c} className="px-3 py-2.5 text-center"><ScoreCell score={r.scores[c].score} /></td>)}
                <td className="whitespace-nowrap px-3 py-2.5 tnum">
                  {total == null ? <span className="text-xs text-muted-foreground">{t('not_scored')}</span> : <><span className="font-semibold">{total}</span><span className="text-xs text-muted-foreground"> /25</span></>}
                </td>
                <td className="px-3 py-2.5"><FlagChips flags={r.flags} compact={compactFlags} /></td>
                <td className="px-3 py-2.5"><StatusBadge status={r.status} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

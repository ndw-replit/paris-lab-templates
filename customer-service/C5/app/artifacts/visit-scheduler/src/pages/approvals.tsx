import { useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { ChevronRight, ExternalLink, Inbox, Layers, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { useStore } from '@/domain/store';
import { sodApplies } from '@/domain/permissions';
import type { ProposalStatus } from '@/domain/types';
import type { TKey } from '@/i18n/translations';
import { CapacityBadge, EmptyState, KV, Mono, PageHeader, Panel, RefOnlyNote, SortTh, StatusBadge, Th, type SortDir } from '@/components/app/common';
import { useLabels, useVisits, type VisitRow } from '@/components/app/model';
import { DecisionPanel, EvidenceList, LinkedOps, ManagerReviewBox, OutOfAreaList, ProposalMeta, WorkflowTrack } from '@/components/app/sections';
import { FilterSelect } from './requests';

type Tab = 'decision' | 'evidence' | 'related';
const STATUS_RANK: Record<ProposalStatus, number> = { Submitted: 0, Draft: 1, Rejected: 2, Approved: 3 };

function proposalLabel(row: VisitRow, t: (k: TKey) => string, techName: (id: string | null) => string) {
  if (!row.gap) return row.tech?.name ?? t('no_tech');
  const p = row.proposal;
  if (!p.coverType) return t('cover_none');
  let s = t(`cover_${p.coverType}` as TKey);
  if (p.coverOption === 'crossarea' && p.crossAreaTechId) s += ` · ${techName(p.crossAreaTechId)}`;
  else if (p.coverOption === 'external') s += ` · ${t('cover_option_external')}`;
  return s;
}

function OpsDrawer({ open, focus, onClose }: { open: boolean; focus: string | null; onClose: () => void }) {
  const { t, lang } = useLabels();
  const { ws } = useStore();
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-[min(520px,100vw)] overflow-y-auto bg-background sm:max-w-[520px]" data-testid="drawer-related">
        <SheetHeader className="text-left">
          <SheetTitle>{t('related_drawer_title')}</SheetTitle>
          <SheetDescription>{t('related_drawer_sub')}</SheetDescription>
        </SheetHeader>
        <div className="mt-4 space-y-3">
          <RefOnlyNote text={t('ref_only')} />
          <ul className="space-y-2 stagger">
            {ws.opsRequests.map((o) => {
              const links = ws.proposals.filter((p) => p.linkedOpsRequestIds.includes(o.id)).map((p) => p.id);
              return (
                <li key={o.id} className={cn('rounded-lg border bg-card p-3.5 shadow-xs', focus === o.id ? 'border-primary/50 ring-2 ring-primary/15' : 'border-card-border')} data-testid={`card-ops-${o.id}`}>
                  <div className="flex items-center justify-between">
                    <Mono className="text-[13px] font-semibold">{o.id}</Mono>
                    <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[11px]">{t(`ops_status_${o.status}` as TKey)}</span>
                  </div>
                  <dl className="mt-2 grid grid-cols-2 gap-2">
                    <KV label={t('perm_action')}>{t(`ops_type_${o.type}` as TKey)}</KV>
                    <KV label={t('amount')}>
                      <span className="num">€{o.amountEur.toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB')}</span>
                    </KV>
                    <KV label={t('col_site')}>{o.site}</KV>
                    <KV label={t('safety')}>{o.safetyRelated ? t('yes') : t('no')}</KV>
                  </dl>
                  <p className="mt-2 text-[11px] text-muted-foreground">{links.length ? t('linked_to', { ids: links.join(', ') }) : t('not_linked')}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default function ApprovalsPage() {
  const { t, techName, personName, proposedSlot, reasonText, skillCap } = useLabels();
  const { ws, person } = useStore();
  const rows = useVisits();
  const search = useSearch();
  const [, navigate] = useLocation();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const status = params.get('status') ?? 'all';
  const gap = params.get('gap') ?? 'all';
  const openId = params.get('id');
  const related = params.get('related');
  const [tab, setTab] = useState<Tab>('decision');
  const [sort, setSort] = useState<{ key: 'status' | 'id' | 'maker'; dir: SortDir }>({ key: 'status', dir: 'asc' });

  const setParam = (k: string, v: string | null) => {
    const next = new URLSearchParams(search);
    if (v === null || v === 'all') next.delete(k);
    else next.set(k, v);
    const qs = next.toString();
    navigate(`/approvals${qs ? `?${qs}` : ''}`, { replace: true });
  };

  const counts = useMemo(() => {
    const c = (s: ProposalStatus) => rows.filter((r) => r.proposal.status === s).length;
    return { Submitted: c('Submitted'), Approved: c('Approved'), Rejected: c('Rejected'), Draft: c('Draft') };
  }, [rows]);

  const filtered = useMemo(() => {
    const list = rows.filter((r) => (status === 'all' || r.proposal.status === status) && (gap === 'all' || (gap === 'gap' ? r.gap : !r.gap)));
    return [...list].sort((a, b) => {
      let c = 0;
      if (sort.key === 'status') c = STATUS_RANK[a.proposal.status] - STATUS_RANK[b.proposal.status] || a.req.id.localeCompare(b.req.id);
      else if (sort.key === 'maker') c = personName(a.proposal.createdBy).localeCompare(personName(b.proposal.createdBy));
      else c = a.req.id.localeCompare(b.req.id);
      return sort.dir === 'asc' ? c : -c;
    });
  }, [rows, status, gap, sort, personName]);

  const open = rows.find((r) => r.proposal.id === openId || r.req.id === openId);
  const toggle = (key: 'status' | 'id' | 'maker') => setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }));

  const tiles: { s: ProposalStatus; label: TKey }[] = [
    { s: 'Submitted', label: 'awaiting' },
    { s: 'Approved', label: 'approved_count' },
    { s: 'Rejected', label: 'rejected_count' },
    { s: 'Draft', label: 'draft_count' },
  ];

  return (
    <div>
      <PageHeader
        title={t('ap_title')}
        sub={t('ap_sub')}
        actions={
          <Button size="sm" variant="outline" onClick={() => setParam('related', 'all')} data-testid="button-related-records">
            <Layers /> {t('related_btn')}
          </Button>
        }
      />
      <div className="mb-3 grid grid-cols-4 gap-3">
        {tiles.map(({ s, label }, i) => (
          <button
            key={s}
            type="button"
            onClick={() => setParam('status', status === s ? 'all' : s)}
            data-testid={`tile-status-${s}`}
            style={{ animationDelay: `${i * 40}ms` }}
            className={cn('flex items-center justify-between rounded-lg border bg-card px-4 py-3 text-left shadow-xs transition-all rise hover:border-primary/30', status === s ? 'border-primary/50 ring-2 ring-primary/10' : 'border-card-border')}
          >
            <span>
              <span className="block text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{t(label)}</span>
              <span className="num mt-1 block text-2xl font-semibold leading-none">{counts[s]}</span>
            </span>
            <StatusBadge status={s} />
          </button>
        ))}
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-4 rounded-lg border border-card-border bg-card px-3 py-2.5 shadow-xs">
        <FilterSelect
          label={t('filter_status')}
          value={status}
          onChange={(v) => setParam('status', v)}
          testId="select-approvals-status"
          options={[{ value: 'all', label: t('all') }, ...(['Draft', 'Submitted', 'Approved', 'Rejected'] as ProposalStatus[]).map((s) => ({ value: s, label: t(`status_${s}`) }))]}
        />
        <FilterSelect
          label={t('filter_gap')}
          value={gap}
          onChange={(v) => setParam('gap', v)}
          testId="select-approvals-gap"
          options={[
            { value: 'all', label: t('all') },
            { value: 'gap', label: t('only_gaps') },
            { value: 'matched', label: t('only_matched') },
          ]}
        />
        <span className="num ml-auto text-xs text-muted-foreground">{t('results', { n: filtered.length, total: rows.length })}</span>
      </div>

      <div className="overflow-hidden rounded-lg border border-card-border bg-card shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-[13px]" data-testid="table-approvals">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <SortTh label={t('col_request')} active={sort.key === 'id'} dir={sort.dir} onClick={() => toggle('id')} testId="sort-ap-id" />
                <Th>{t('col_proposal')}</Th>
                <Th>{t('col_proposed_slot')}</Th>
                <Th>{t('col_gap_reason')}</Th>
                <SortTh label={t('col_maker')} active={sort.key === 'maker'} dir={sort.dir} onClick={() => toggle('maker')} testId="sort-ap-maker" />
                <Th>{t('last_edited')}</Th>
                <SortTh label={t('col_status')} active={sort.key === 'status'} dir={sort.dir} onClick={() => toggle('status')} testId="sort-ap-status" />
                <th className="w-8" />
              </tr>
            </thead>
            <tbody className="stagger" key={`${status}${gap}`}>
              {filtered.map((r) => (
                <tr
                  key={r.proposal.id}
                  onClick={() => {
                    setTab('decision');
                    setParam('id', r.proposal.id);
                  }}
                  data-testid={`row-approval-${r.proposal.id}`}
                  className={cn('group cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-primary-soft/40', open?.proposal.id === r.proposal.id && 'bg-primary-soft/60')}
                >
                  <td className="px-3 py-2.5">
                    <Mono className="font-medium">{r.proposal.id}</Mono>
                    <p className="text-[11px] text-muted-foreground">
                      {r.req.site} · {r.req.area} · {skillCap(r.req.skill)}
                    </p>
                  </td>
                  <td className={cn('px-3 py-2.5', r.gap && 'text-accent-foreground')}>{proposalLabel(r, t, techName)}</td>
                  <td className="px-3 py-2.5 text-xs whitespace-nowrap">{proposedSlot(r)}</td>
                  <td className="max-w-[220px] px-3 py-2.5 text-xs text-destructive">{r.gap ? reasonText(r) : <span className="text-muted-foreground">{t('none')}</span>}</td>
                  <td className="px-3 py-2.5 text-xs">{personName(r.proposal.createdBy)}</td>
                  <td className="px-3 py-2.5 text-xs">
                    {personName(r.proposal.lastEditedBy)}
                    {sodApplies(person.id, r.proposal) && <ShieldAlert className="ml-1 inline size-3 text-warn" />}
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusBadge status={r.proposal.status} />
                  </td>
                  <td className="pr-3">
                    <ChevronRight className="size-4 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <EmptyState icon={Inbox} title={t('ap_empty_title')} body={t('ap_empty_body')} action={<Button size="sm" variant="outline" onClick={() => navigate('/approvals', { replace: true })}>{t('clear_filters')}</Button>} />}
      </div>

      <Sheet open={!!open} onOpenChange={(o) => !o && setParam('id', null)}>
        <SheetContent side="right" className="w-[min(620px,100vw)] overflow-y-auto bg-background p-0 sm:max-w-[620px]" data-testid="drawer-approval">
          {open && (
            <>
              <SheetHeader className="sticky top-0 z-10 space-y-0 border-b border-border bg-background/95 px-6 pt-5 text-left backdrop-blur">
                <div className="flex items-center gap-2">
                  <Mono className="rounded bg-primary px-1.5 py-0.5 text-[11px] text-primary-foreground">{open.proposal.id}</Mono>
                  <CapacityBadge row={open} />
                </div>
                <SheetTitle className="pt-2 text-lg">{open.req.site}</SheetTitle>
                <SheetDescription className="pb-3 text-xs">
                  {proposalLabel(open, t, techName)} · {proposedSlot(open)}
                </SheetDescription>
                <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
                  <TabsList className="h-9 w-full justify-start gap-4 rounded-none bg-transparent p-0">
                    {(['decision', 'evidence', 'related'] as Tab[]).map((k) => (
                      <TabsTrigger
                        key={k}
                        value={k}
                        data-testid={`tab-ap-${k}`}
                        className="h-9 rounded-none border-b-2 border-transparent px-0.5 text-[13px] text-muted-foreground shadow-none data-[state=active]:border-accent-strong data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
                      >
                        {t(k === 'decision' ? 'tab_decision' : k === 'evidence' ? 'tab_evidence' : 'tab_related')}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              </SheetHeader>
              <div key={`${open.proposal.id}-${tab}-${ws.version}`} className="space-y-4 px-6 py-5 rise">
                {tab === 'decision' && (
                  <>
                    <Panel title={t('workflow')}>
                      <WorkflowTrack p={open.proposal} />
                      <div className="my-4 h-px bg-border/70" />
                      <ProposalMeta p={open.proposal} />
                    </Panel>
                    {open.gap && (
                      <Panel title={t('gap_fix')}>
                        <dl className="grid grid-cols-2 gap-3">
                          <KV label={t('cover_type')}>{open.proposal.coverType ? t(`cover_${open.proposal.coverType}` as TKey) : t('cover_none')}</KV>
                          <KV label={t('cover_option')}>
                            {open.proposal.coverOption ? t(open.proposal.coverOption === 'external' ? 'cover_option_external' : 'cover_option_crossarea') : t('none')}
                            {open.proposal.crossAreaTechId && <span className="block text-xs text-warn">{techName(open.proposal.crossAreaTechId)} · {t('cross_area_flag')}</span>}
                          </KV>
                          <KV label={t('cover_request')} className="col-span-2">
                            <p className="whitespace-pre-wrap text-[13px] leading-relaxed">{open.proposal.coverRequestText || <span className="italic text-muted-foreground">{t('empty_text')}</span>}</p>
                          </KV>
                        </dl>
                      </Panel>
                    )}
                    <Panel title={t('tab_decision')}>
                      <DecisionPanel row={open} />
                    </Panel>
                    {open.gap && (
                      <Panel title={t('manager_review')}>
                        <ManagerReviewBox row={open} />
                      </Panel>
                    )}
                    <div className="flex justify-end">
                      <Button size="sm" variant="ghost" onClick={() => navigate(`/requests?id=${open.req.id}`)} data-testid="button-open-request">
                        <ExternalLink /> {t('open_record')}
                      </Button>
                    </div>
                  </>
                )}
                {tab === 'evidence' && (
                  <>
                    <Panel title={t('evidence')}>
                      <EvidenceList row={open} />
                    </Panel>
                    <Panel title={open.gap ? t('gap_reason') : t('col_reason')}>
                      <p className={cn('text-[13px]', open.gap && 'font-medium text-destructive')}>{reasonText(open)}</p>
                      {open.gap && (
                        <div className="mt-3">
                          <OutOfAreaList row={open} />
                        </div>
                      )}
                    </Panel>
                  </>
                )}
                {tab === 'related' && (
                  <Panel title={t('related_records')}>
                    <LinkedOps row={open} />
                  </Panel>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <OpsDrawer open={!!related} focus={related} onClose={() => setParam('related', null)} />
    </div>
  );
}

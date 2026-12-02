import { AlertTriangle, MapPin, Wrench } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useStore } from '@/domain/store';
import { CapacityBadge, KV, Mono, Panel, StatusBadge } from './common';
import { useLabels, useVisits } from './model';
import {
  CandidateList,
  CustomerUpdateEditor,
  EvidenceList,
  GapCoverForm,
  LinkedOps,
  ManagerReviewBox,
  OutOfAreaList,
  ProposalMeta,
  ReminderEditor,
  ScheduleEditor,
  SubmitBar,
  WorkflowTrack,
} from './sections';

export type DrawerTab = 'request' | 'match' | 'comm';

export function RequestDrawer({ requestId, tab, onTab, onClose }: { requestId: string | null; tab: DrawerTab; onTab: (t: DrawerTab) => void; onClose: () => void }) {
  const rows = useVisits();
  const row = rows.find((r) => r.req.id === requestId);
  const { ws } = useStore();
  const { t, skillCap, slotLong, reasonText } = useLabels();
  return (
    <Sheet open={!!row} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-[min(680px,100vw)] overflow-y-auto border-l-border bg-background p-0 sm:max-w-[680px]" data-testid="drawer-request">
        {row && (
          <>
            <SheetHeader className="sticky top-0 z-10 space-y-0 border-b border-border bg-background/95 px-6 pb-0 pt-5 text-left backdrop-blur">
              <div className="flex items-center gap-2">
                <Mono className="rounded bg-primary px-1.5 py-0.5 text-[11px] text-primary-foreground">{row.req.id}</Mono>
                <StatusBadge status={row.proposal.status} key={row.proposal.status} className="pop" />
                <CapacityBadge row={row} />
              </div>
              <SheetTitle className="pt-2 text-lg font-semibold tracking-tight">{row.req.site}</SheetTitle>
              <SheetDescription className="flex items-center gap-3 pb-3 text-xs">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3" /> {row.req.area}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Wrench className="size-3" /> {skillCap(row.req.skill)}
                </span>
                <span>{slotLong(row.req)}</span>
              </SheetDescription>
              <Tabs value={tab} onValueChange={(v) => onTab(v as DrawerTab)}>
                <TabsList className="h-9 w-full justify-start gap-4 rounded-none bg-transparent p-0">
                  {(['request', 'match', 'comm'] as DrawerTab[]).map((k) => (
                    <TabsTrigger
                      key={k}
                      value={k}
                      data-testid={`tab-${k}`}
                      className="relative h-9 rounded-none border-b-2 border-transparent px-0.5 text-[13px] text-muted-foreground shadow-none data-[state=active]:border-accent-strong data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
                    >
                      {t(k === 'request' ? 'tab_request' : k === 'match' ? 'tab_match' : 'tab_comm')}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </SheetHeader>
            <div key={`${row.proposal.id}-${ws.version}-${tab}`} className="space-y-4 px-6 py-5 rise">
              {tab === 'request' && (
                <>
                  <Panel title={t('request_details')}>
                    <dl className="grid grid-cols-3 gap-x-4 gap-y-3">
                      <KV label={t('col_id')}>
                        <Mono>{row.req.id}</Mono>
                      </KV>
                      <KV label={t('col_site')}>{row.req.site}</KV>
                      <KV label={t('col_area')}>{row.req.area}</KV>
                      <KV label={t('col_skill')}>{skillCap(row.req.skill)}</KV>
                      <KV label={t('col_slot')} className="col-span-2">
                        {slotLong(row.req)}
                      </KV>
                      <KV label={t('col_tech')}>{row.tech ? `${row.tech.name}` : <span className="text-destructive">{t('no_tech')}</span>}</KV>
                      <KV label={row.gap ? t('gap_reason') : t('col_reason')} className="col-span-2">
                        <span className={row.gap ? 'text-destructive' : ''}>{reasonText(row)}</span>
                      </KV>
                    </dl>
                  </Panel>
                  <Panel title={t('proposal_title')} sub={<Mono>{row.proposal.id}</Mono>}>
                    <WorkflowTrack p={row.proposal} />
                    <div className="my-4 h-px bg-border/70" />
                    <ProposalMeta p={row.proposal} />
                  </Panel>
                  <Panel title={t('schedule_edit')}>
                    <ScheduleEditor row={row} />
                  </Panel>
                  <SubmitBar row={row} />
                </>
              )}
              {tab === 'match' && (
                <>
                  <Panel title={t('evidence')}>
                    <EvidenceList row={row} />
                  </Panel>
                  {!row.gap ? (
                    <Panel title={t('eligible_candidates')}>
                      <CandidateList row={row} />
                    </Panel>
                  ) : (
                    <>
                      <div className="flex gap-2.5 rounded-lg border border-destructive/20 bg-danger-soft/60 px-3.5 py-3">
                        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
                        <div>
                          <p className="text-[13px] font-semibold text-destructive">{reasonText(row)}</p>
                          <p className="text-xs text-foreground/70">{t('gaps_sub')}</p>
                        </div>
                      </div>
                      <Panel title={t('out_of_area_title')}>
                        <OutOfAreaList row={row} />
                      </Panel>
                      <Panel title={t('gap_fix')} sub={t('gap_fix_sub')}>
                        <GapCoverForm row={row} />
                      </Panel>
                      <Panel title={t('related_records')}>
                        <LinkedOps row={row} />
                      </Panel>
                      <Panel title={t('manager_review')}>
                        <ManagerReviewBox row={row} />
                      </Panel>
                      <SubmitBar row={row} />
                    </>
                  )}
                </>
              )}
              {tab === 'comm' && (
                <>
                  <Panel title={t('customer_update')}>
                    <CustomerUpdateEditor row={row} />
                  </Panel>
                  <Panel title={t('reminder')}>
                    <ReminderEditor row={row} />
                  </Panel>
                </>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

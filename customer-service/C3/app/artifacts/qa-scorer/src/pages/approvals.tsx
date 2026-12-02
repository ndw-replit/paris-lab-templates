import { useState } from 'react';
import { useSearch } from 'wouter';
import { CheckCircle2, ClipboardCheck, Inbox, ShieldAlert, Undo2, XCircle, MousePointerClick } from 'lucide-react';
import { useWorkspace } from '@/store/workspace';
import { CRITERIA, PEOPLE, convById, personById, type PersonId, type Review, type ReviewStatus } from '@/data/seed';
import { check } from '@/lib/permissions';
import { totalOf } from '@/lib/review-utils';
import { EmptyState, Guarded, PageHeader, Panel, PriorityBadge, ScoreCell, StatusBadge, Initials } from '@/components/common';
import { Transcript } from '@/components/review-drawer';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const authorOf = (r: Review): PersonId | null => r.submittedBy ?? r.lastEditedBy;

export default function Approvals() {
  const { t, state, person, approve, reject, returnToDraft, fmtDateTime } = useWorkspace();
  const search = useSearch();
  const initial = new URLSearchParams(search).get('open');
  const [status, setStatus] = useState<'all' | ReviewStatus>(initial ? 'all' : 'submitted');
  const [author, setAuthor] = useState<'all' | PersonId | 'system'>('all');
  const [sel, setSel] = useState<string | null>(initial);
  const [dlg, setDlg] = useState<null | 'reject' | 'return'>(null);
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);

  const rows = state.reviews.filter((r) => (status === 'all' || r.status === status) && (author === 'all' || (authorOf(r) ?? 'system') === author));
  const r = state.reviews.find((x) => x.id === sel) ?? null;

  const doApprove = () => {
    if (!r) return;
    approve(r.id);
    toast({ title: t('toast_approved'), description: t('toast_approved_desc', { id: r.id }) });
  };
  const confirmReason = () => {
    setTouched(true);
    if (!r || !reason.trim()) return;
    if (dlg === 'reject') {
      reject(r.id, reason.trim());
      toast({ title: t('toast_rejected'), description: t('toast_rejected_desc', { id: r.id }) });
    } else {
      returnToDraft(r.id, reason.trim());
      toast({ title: t('toast_returned'), description: t('toast_returned_desc', { id: r.id }) });
    }
    setDlg(null);
  };
  const openDlg = (k: 'reject' | 'return') => { setReason(''); setTouched(false); setDlg(k); };

  const approveCheck = r ? check(person, 'approve_review', t, r) : { allowed: false, reason: '' };
  const rejectCheck = r ? check(person, 'reject_review', t, r) : { allowed: false, reason: '' };
  const returnCheck = r ? check(person, 'return_to_draft', t, r) : { allowed: false, reason: '' };
  const sod = r && (r.submittedBy === person || r.lastEditedBy === person) && (r.status === 'submitted');

  return (
    <div>
      <PageHeader title={t('ap_title')} sub={t('ap_sub')} />
      <div className="grid grid-cols-[380px_1fr] gap-4">
        <Panel
          bodyClass="p-0"
          title={
            <div className="flex gap-2 font-normal">
              <Select value={status} onValueChange={(v) => setStatus(v as 'all' | ReviewStatus)}>
                <SelectTrigger className="h-8 w-[150px] text-[12.5px]" data-testid="filter-approval-status"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('all_statuses')}</SelectItem>
                  {(['submitted', 'approved', 'rejected', 'draft'] as const).map((s) => <SelectItem key={s} value={s}>{t(`status_${s}`)}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={author} onValueChange={(v) => setAuthor(v as PersonId)}>
                <SelectTrigger className="h-8 w-[170px] text-[12.5px]" data-testid="filter-author"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('all_authors')}</SelectItem>
                  <SelectItem value="system">{t('system_sync')}</SelectItem>
                  {PEOPLE.filter((p) => p.role === 'analyst' || p.role === 'coach').map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          }
        >
          {rows.length === 0 ? (
            <EmptyState icon={<Inbox className="h-5 w-5" />} title={t('ap_empty')} body={t('ap_empty_body')} action={status !== 'all' ? <Button size="sm" variant="outline" onClick={() => { setStatus('all'); setAuthor('all'); }}>{t('clear_filters')}</Button> : undefined} />
          ) : (
            <ul>
              {rows.map((x) => {
                const a = authorOf(x);
                const total = totalOf(x.scores);
                return (
                  <li key={x.id}>
                    <button
                      onClick={() => setSel(x.id)}
                      data-testid={`row-approval-${x.id}`}
                      className={cn('relative flex w-full items-center gap-3 border-b border-border/60 px-4 py-3 text-left transition-colors hover:bg-accent/10', sel === x.id && 'bg-accent/15')}
                    >
                      {sel === x.id && <span className="absolute inset-y-0 left-0 w-[3px] bg-accent" />}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-primary tnum">{x.id}</span>
                          <span className="truncate text-[12.5px]">{x.agent}</span>
                          {x.priority && <PriorityBadge />}
                        </div>
                        <div className="mt-0.5 text-[11.5px] text-muted-foreground">
                          {a ? t(x.submittedBy ? 'author_submitted' : 'author_edited', { name: personById(a).name }) : t('system_sync')}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[13px] font-semibold tnum">{total ?? '–'}<span className="text-[11px] font-normal text-muted-foreground">/25</span></div>
                        <StatusBadge status={x.status} />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        {!r ? (
          <Panel><EmptyState icon={<MousePointerClick className="h-5 w-5" />} title={t('ap_select')} body={t('ap_sub')} /></Panel>
        ) : (
          <div className="space-y-4">
            <Panel
              title={<span className="flex items-center gap-2"><ClipboardCheck className="h-4 w-4 text-primary" />{t('decision')} · <span className="tnum">{r.id}</span> <StatusBadge status={r.status} /></span>}
              sub={`${r.agent} · ${convById(r.id).customerOrg} · ${r.decision ? `${t(`status_${r.decision.kind === 'returned' ? 'draft' : r.decision.kind}`)} ${fmtDateTime(r.decision.at)}` : ''}`}
              actions={
                <div className="flex gap-2">
                  {r.status === 'approved' ? (
                    <Guarded variant="outline" size="sm" check={returnCheck} onClick={() => openDlg('return')} data-testid="button-return-draft"><Undo2 className="mr-1.5 h-3.5 w-3.5" />{t('return_to_draft')}</Guarded>
                  ) : (
                    <>
                      <Guarded variant="outline" size="sm" check={rejectCheck} onClick={() => openDlg('reject')} data-testid="button-reject" className="text-destructive"><XCircle className="mr-1.5 h-3.5 w-3.5" />{t('reject')}</Guarded>
                      <Guarded size="sm" check={approveCheck} onClick={doApprove} data-testid="button-approve"><CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />{t('approve')}</Guarded>
                    </>
                  )}
                </div>
              }
              bodyClass={sod || r.decision?.reason ? 'p-4' : 'hidden'}
            >
              {sod && (
                <div className="flex items-center gap-2 rounded-md border border-accent bg-accent/20 px-3 py-2 text-[12.5px] text-accent-foreground" data-testid="notice-sod">
                  <ShieldAlert className="h-4 w-4 shrink-0" />{approveCheck.reason}
                </div>
              )}
              {r.decision?.reason && (
                <div className={cn('text-[12.5px] text-muted-foreground', sod && 'mt-2')}>
                  {t(r.decision.kind === 'rejected' ? 'rejected_notice' : 'returned_notice', { name: personById(r.decision.by).name, reason: r.decision.reason })}
                </div>
              )}
            </Panel>
            <div className="grid grid-cols-2 gap-4">
              <Panel title={t('tab_transcript')} sub={`${convById(r.id).source} · ${t(`channel_${convById(r.id).channel}`)} · ${fmtDateTime(convById(r.id).receivedAt)}`}>
                <Transcript id={r.id} compact />
              </Panel>
              <Panel title={t('tab_scorecard')} actions={<span className="text-lg font-semibold text-primary tnum">{totalOf(r.scores) ?? '–'}<span className="text-xs font-normal text-muted-foreground"> /25</span></span>}>
                <ul className="space-y-3">
                  {CRITERIA.map((c) => {
                    const s = r.scores[c];
                    return (
                      <li key={c} className="border-b border-border/60 pb-2.5 last:border-0">
                        <div className="flex items-center gap-2">
                          <ScoreCell score={s.score} />
                          <span className="text-[12.5px] font-medium">{t(`crit_${c}`)}</span>
                        </div>
                        <div className="mt-1 pl-8 text-[12px]">
                          {s.evidenceMissing ? (
                            <span className="text-[hsl(4_55%_38%)]">{t('evidence_missing')}: {s.missingStatement || t('none')}</span>
                          ) : (
                            <span className="italic text-foreground/80">{s.quote ? `“${s.quote}”` : t('no_quote')}</span>
                          )}
                          {s.rationale && <div className="text-muted-foreground">{s.rationale}</div>}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-3 rounded-md border border-border bg-secondary/40 p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('coaching_note')}</div>
                  <p className="mt-1 whitespace-pre-wrap text-[12.5px] leading-relaxed">{r.coachingNote || t('none')}</p>
                </div>
                {authorOf(r) && <div className="mt-3 flex items-center gap-2 text-[11.5px] text-muted-foreground"><Initials name={personById(authorOf(r)!).name} className="h-5 w-5 text-[9px]" />{t(r.submittedBy ? 'author_submitted' : 'author_edited', { name: personById(authorOf(r)!).name })}</div>}
              </Panel>
            </div>
          </div>
        )}
      </div>

      <Dialog open={dlg !== null} onOpenChange={(o) => !o && setDlg(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{r ? t(dlg === 'reject' ? 'reject_title' : 'return_title', { id: r.id }) : ''}</DialogTitle>
            <DialogDescription>{t(dlg === 'reject' ? 'reject_body' : 'return_body')}</DialogDescription>
          </DialogHeader>
          <label className="text-[12px] font-medium">{t('reason')} *</label>
          <Textarea rows={4} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('reason_ph')} data-testid="input-reason" />
          {touched && !reason.trim() && <p className="text-[12px] text-destructive">{t('reason_required')}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDlg(null)}>{t('cancel')}</Button>
            <Button variant={dlg === 'reject' ? 'destructive' : 'default'} onClick={confirmReason} data-testid="button-confirm-reason">{t(dlg === 'reject' ? 'reject' : 'return_to_draft')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

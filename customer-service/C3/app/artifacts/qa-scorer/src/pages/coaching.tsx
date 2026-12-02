import { useEffect, useState } from 'react';
import { useSearch } from 'wouter';
import { CalendarClock, CheckCircle2, HeartHandshake, Pencil, Plus, Undo2, GanttChartSquare, CalendarDays, Lock } from 'lucide-react';
import { useWorkspace, type CoachingInput } from '@/store/workspace';
import { CRITERIA, PEOPLE, personById, type CoachingAction, type CriterionKey, type PersonId, type Stage } from '@/data/seed';
import { check } from '@/lib/permissions';
import { totalOf } from '@/lib/review-utils';
import { EmptyState, Guarded, Initials, PageHeader, Panel, StageBadge } from '@/components/common';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const STAGES: Stage[] = ['planned', 'scheduled', 'complete'];

export default function Coaching() {
  const { t, state, person, createCoaching, editCoaching, setStage, fmtDate } = useWorkspace();
  const search = useSearch();
  const approved = state.reviews.filter((r) => r.status === 'approved');
  const [form, setForm] = useState<null | { id: string | null; v: CoachingInput }>(null);
  const [sched, setSched] = useState<null | { id: string; date: string }>(null);
  const [highlight, setHighlight] = useState<string | null>(null);

  useEffect(() => {
    const id = new URLSearchParams(search).get('open');
    if (id) {
      setHighlight(id);
      const tm = setTimeout(() => setHighlight(null), 2400);
      return () => clearTimeout(tm);
    }
    return undefined;
  }, [search]);

  const createBase = check(person, 'coaching_create', t);
  const createCheck = createBase.allowed && approved.length === 0 ? { allowed: false, reason: t('reason_no_approved') } : createBase;

  const newForm = () => {
    const r = approved[0];
    const weakest = [...CRITERIA].sort((a, b) => (r.scores[a].score ?? 9) - (r.scores[b].score ?? 9))[0];
    setForm({ id: null, v: { reviewId: r.id, focus: weakest, owner: 'julien', due: '2026-12-04', sessionDate: null, plan: '' } });
  };
  const submitForm = () => {
    if (!form) return;
    if (form.id) {
      editCoaching(form.id, form.v);
      toast({ title: t('toast_co_updated'), description: `${form.id} · ${form.v.reviewId}` });
    } else {
      createCoaching(form.v);
      toast({ title: t('toast_co_created'), description: `${form.v.reviewId} · ${t(`crit_${form.v.focus}`)}` });
    }
    setForm(null);
  };
  const move = (c: CoachingAction, stage: Stage, sessionDate?: string | null) => {
    setStage(c.id, stage, sessionDate);
    toast({ title: t('toast_stage', { stage: t(`stage_${stage}`) }), description: `${c.id} · ${c.agent}` });
  };

  return (
    <div>
      <PageHeader
        title={t('co_title')}
        sub={t('co_sub')}
        actions={<Guarded check={createCheck} onClick={newForm} data-testid="button-new-coaching"><Plus className="mr-1.5 h-4 w-4" />{t('new_action')}</Guarded>}
      />
      <div className="mb-4 flex items-center gap-3 rounded-lg border border-accent/70 bg-accent/15 px-4 py-3" data-testid="text-principle">
        <HeartHandshake className="h-5 w-5 shrink-0 text-primary" />
        <div className="text-[13px]"><span className="font-semibold text-primary">{t('co_principle_title')}.</span> {t('ov_principle')}</div>
        <span className="ml-auto text-[11.5px] text-muted-foreground">{t('co_approved_count', { n: approved.length })}</span>
      </div>

      {state.coaching.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<GanttChartSquare className="h-5 w-5" />}
            title={t('co_empty_title')}
            body={approved.length ? t('co_empty_ready') : t('co_empty_body')}
            action={<Guarded size="sm" check={createCheck} onClick={newForm} data-testid="button-new-coaching-empty"><Plus className="mr-1.5 h-4 w-4" />{t('new_action')}</Guarded>}
          />
        </Panel>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {STAGES.map((st) => {
            const items = state.coaching.filter((c) => c.stage === st);
            return (
              <section key={st} className="rounded-lg border border-border bg-secondary/35" data-testid={`column-${st}`}>
                <header className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
                  <StageBadge stage={st} />
                  <span className="text-[12px] font-medium text-muted-foreground tnum">{items.length}</span>
                </header>
                <div className="min-h-[240px] space-y-2.5 p-2.5">
                  {items.length === 0 && <div className="rounded-md border border-dashed border-border px-3 py-8 text-center text-[12px] text-muted-foreground">{t('col_empty')}</div>}
                  {items.map((c) => {
                    const r = state.reviews.find((x) => x.id === c.reviewId)!;
                    const editC = c.stage === 'complete' ? { allowed: false, reason: t('reason_already_complete') } : check(person, 'coaching_edit', t);
                    const schedC = check(person, 'coaching_schedule', t);
                    const compC = check(person, 'coaching_complete', t);
                    return (
                      <article key={c.id} data-testid={`card-coaching-${c.id}`} className={cn('rounded-md border bg-card p-3 shadow-[0_1px_2px_hsl(215_40%_20%/0.05)] transition-all hover:-translate-y-px hover:shadow-md', highlight === c.id ? 'border-accent ring-2 ring-accent/50' : 'border-card-border')}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Initials name={c.agent} />
                            <div className="leading-tight">
                              <div className="text-[13px] font-semibold">{c.agent}</div>
                              <div className="text-[11px] text-muted-foreground tnum">{c.id} · {c.reviewId} · {totalOf(r.scores) ?? '–'}/25</div>
                            </div>
                          </div>
                          <Guarded size="icon" variant="ghost" className="h-7 w-7" check={editC} onClick={() => setForm({ id: c.id, v: { reviewId: c.reviewId, focus: c.focus, owner: c.owner, due: c.due, sessionDate: c.sessionDate, plan: c.plan } })} data-testid={`button-edit-${c.id}`} aria-label={t('edit_action')}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Guarded>
                        </div>
                        <div className="mt-2.5 rounded bg-accent/20 px-2 py-1 text-[11.5px] font-medium text-accent-foreground">{t(`crit_${c.focus}`)}</div>
                        {c.plan && <p className="mt-2 line-clamp-2 text-[12px] text-muted-foreground">{c.plan}</p>}
                        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted-foreground">
                          <span className="flex items-center gap-1"><Initials name={personById(c.owner).name} className="h-4 w-4 text-[8px]" />{personById(c.owner).name}</span>
                          <span className="flex items-center gap-1"><CalendarDays className="h-3 w-3" />{t('due', { date: fmtDate(c.due, { day: 'numeric', month: 'short' }) })}</span>
                          <span className={cn('flex items-center gap-1', c.sessionDate && 'text-primary')}><CalendarClock className="h-3 w-3" />{c.sessionDate ? t('session', { date: fmtDate(c.sessionDate, { day: 'numeric', month: 'short' }) }) : t('no_session')}</span>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border/60 pt-2.5">
                          {c.stage === 'planned' && (
                            <>
                              <Guarded size="sm" variant="outline" className="h-7 text-[11.5px]" check={schedC} onClick={() => setSched({ id: c.id, date: c.sessionDate ?? '2026-12-01' })} data-testid={`button-schedule-${c.id}`}><CalendarClock className="mr-1 h-3 w-3" />{t('schedule')}</Guarded>
                              <Guarded size="sm" variant="outline" className="h-7 text-[11.5px]" check={!schedC.allowed ? schedC : c.sessionDate ? schedC : { allowed: false, reason: t('reason_needs_session') }} onClick={() => move(c, 'scheduled')} data-testid={`button-move-scheduled-${c.id}`}>{t('move_scheduled')}</Guarded>
                            </>
                          )}
                          {c.stage === 'scheduled' && (
                            <>
                              <Guarded size="sm" className="h-7 text-[11.5px]" check={compC} onClick={() => move(c, 'complete')} data-testid={`button-complete-${c.id}`}><CheckCircle2 className="mr-1 h-3 w-3" />{t('mark_complete')}</Guarded>
                              <Guarded size="sm" variant="ghost" className="h-7 text-[11.5px]" check={schedC} onClick={() => setSched({ id: c.id, date: c.sessionDate ?? '2026-12-01' })} data-testid={`button-reschedule-${c.id}`}><CalendarClock className="mr-1 h-3 w-3" />{t('schedule')}</Guarded>
                              <Guarded size="sm" variant="ghost" className="h-7 text-[11.5px]" check={schedC} onClick={() => move(c, 'planned')} data-testid={`button-back-${c.id}`}><Undo2 className="mr-1 h-3 w-3" />{t('back_planned')}</Guarded>
                            </>
                          )}
                          {c.stage === 'complete' && <span className="flex items-center gap-1 text-[11.5px] text-muted-foreground"><Lock className="h-3 w-3" />{t('reason_already_complete')}</span>}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{form?.id ? t('edit_action') : t('new_action')}</DialogTitle>
            <DialogDescription>{t('ov_principle')}</DialogDescription>
          </DialogHeader>
          {form && (
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="mb-1 block text-[12px] font-medium">{t('field_review')}</label>
                <Select value={form.v.reviewId} disabled={!!form.id} onValueChange={(v) => setForm({ ...form, v: { ...form.v, reviewId: v } })}>
                  <SelectTrigger data-testid="select-coaching-review"><SelectValue placeholder={t('select_review')} /></SelectTrigger>
                  <SelectContent>
                    {approved.map((r) => <SelectItem key={r.id} value={r.id}>{r.id} · {r.agent} · {totalOf(r.scores)}/25</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-[12px] font-medium">{t('field_focus')}</label>
                <Select value={form.v.focus} onValueChange={(v) => setForm({ ...form, v: { ...form.v, focus: v as CriterionKey } })}>
                  <SelectTrigger data-testid="select-coaching-focus"><SelectValue /></SelectTrigger>
                  <SelectContent>{CRITERIA.map((c) => <SelectItem key={c} value={c}>{t(`crit_${c}`)}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium">{t('field_owner')}</label>
                <Select value={form.v.owner} onValueChange={(v) => setForm({ ...form, v: { ...form.v, owner: v as PersonId } })}>
                  <SelectTrigger data-testid="select-coaching-owner"><SelectValue /></SelectTrigger>
                  <SelectContent>{PEOPLE.filter((p) => p.role !== 'hr').map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium">{t('field_due')}</label>
                <Input type="date" value={form.v.due} onChange={(e) => setForm({ ...form, v: { ...form.v, due: e.target.value } })} data-testid="input-coaching-due" />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-[12px] font-medium">{t('field_session')}</label>
                <Input type="date" value={form.v.sessionDate ?? ''} onChange={(e) => setForm({ ...form, v: { ...form.v, sessionDate: e.target.value || null } })} data-testid="input-coaching-session" />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-[12px] font-medium">{t('field_notes')}</label>
                <Textarea rows={3} value={form.v.plan} onChange={(e) => setForm({ ...form, v: { ...form.v, plan: e.target.value } })} placeholder={t('field_notes_ph')} data-testid="input-coaching-plan" />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>{t('cancel')}</Button>
            <Button onClick={submitForm} disabled={!form?.v.due || !form?.v.reviewId} data-testid="button-save-coaching">{form?.id ? t('save_changes') : t('create')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!sched} onOpenChange={(o) => !o && setSched(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t('schedule_title')}</DialogTitle>
            <DialogDescription>{t('schedule_body')}</DialogDescription>
          </DialogHeader>
          <label className="text-[12px] font-medium">{t('field_session')}</label>
          <Input type="date" value={sched?.date ?? ''} onChange={(e) => sched && setSched({ ...sched, date: e.target.value })} data-testid="input-schedule-date" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setSched(null)}>{t('cancel')}</Button>
            <Button
              disabled={!sched?.date}
              data-testid="button-confirm-schedule"
              onClick={() => {
                const c = state.coaching.find((x) => x.id === sched!.id)!;
                move(c, 'scheduled', sched!.date);
                setSched(null);
              }}
            >
              {t('move_scheduled')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

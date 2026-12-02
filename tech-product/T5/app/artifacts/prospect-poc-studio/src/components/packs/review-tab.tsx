import { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, ShieldAlert, ShieldCheck, ThumbsDown, ThumbsUp, Send, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Guard } from '@/components/common/guard';
import { Panel } from '@/components/common/panel';
import { PersonAvatar } from '@/components/common/person-chip';
import { StatusBadge } from '@/components/common/status-badge';
import { PEOPLE } from '@/data/seed';
import type { Pack, Prospect } from '@/data/types';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/i18n';
import { decisionBlocker, editBlocker, eligibility, submitBlocker } from '@/lib/pack-rules';
import { approvePack, rejectPack, submitPack, toggleChecklist } from '@/store/actions';
import { personName } from '@/store/selectors';
import { useAppState } from '@/store/store';
import { cn } from '@/lib/utils';
import { RejectDialog } from './reject-dialog';

export function ReviewTab({ pack, prospect }: { pack: Pack; prospect: Prospect }) {
  const s = useAppState();
  const i18n = useI18n();
  const { t, fmtDateTime } = i18n;
  const { toast } = useToast();
  const [rejectOpen, setRejectOpen] = useState(false);
  const me = s.currentPerson;
  const checkBlocker = editBlocker(pack, me, 'draftTalkTrack', i18n);
  const subBlock = submitBlocker(s, pack, me, i18n);
  const decBlock = decisionBlocker(pack, me, i18n);
  const myElig = eligibility(pack, me);
  const done = pack.checklist.filter((c) => c.done).length;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-4">
        {(myElig.reason === 'sodEdited' || myElig.reason === 'sodCreated') && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="flex items-start gap-3 rounded-lg border border-amber-300/70 bg-amber-50 p-3.5" data-testid="notice-sod">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <div className="text-[12.5px] font-semibold text-amber-900">{t('sod.title')}</div>
              <p className="text-[12.5px] text-amber-900/85">{t(myElig.reason === 'sodEdited' ? 'sod.edited' : 'sod.created')}</p>
            </div>
          </motion.div>
        )}
        <Panel title={t('review.checklist')} subtitle={t('review.checklistSub', { done, total: pack.checklist.length })}>
          <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-muted">
            <motion.div className="h-full rounded-full bg-primary" initial={false} animate={{ width: `${(done / pack.checklist.length) * 100}%` }} transition={{ duration: 0.4 }} />
          </div>
          <ul className="space-y-1">
            {pack.checklist.map((c) => (
              <li key={c.id}>
                <Guard blocked={!!checkBlocker} reason={checkBlocker ?? undefined}>
                  <label className={cn('flex w-full cursor-pointer items-center gap-3 rounded-md px-2 py-2 transition-colors hover:bg-muted/60', checkBlocker && 'cursor-not-allowed')}>
                    <Checkbox checked={c.done} disabled={!!checkBlocker} data-testid={`checkbox-${c.id}`}
                      onCheckedChange={() => {
                        toggleChecklist(pack.id, c.id);
                        toast({ title: c.done ? t('toast.checkCleared') : t('toast.checkDone'), description: t(c.labelKey) });
                      }}
                    />
                    <span className={cn('text-[12.5px]', c.done && 'text-muted-foreground line-through')}>{t(c.labelKey)}</span>
                  </label>
                </Guard>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title={t('review.decision')}>
          <div className="flex flex-wrap items-center gap-2">
            <Guard blocked={!!subBlock} reason={subBlock ?? undefined}>
              <Button disabled={!!subBlock} data-testid="button-submit-pack" onClick={() => { submitPack(pack.id); toast({ title: t('toast.submitted'), description: prospect.name }); }}>
                <Send className="mr-1.5 h-4 w-4" />{t('review.submit')}
              </Button>
            </Guard>
            <Guard blocked={!!decBlock} reason={decBlock ?? undefined}>
              <Button disabled={!!decBlock} data-testid="button-approve-pack" className="bg-[hsl(var(--st-approved))] text-white hover:bg-[hsl(var(--st-approved))]/90"
                onClick={() => { approvePack(pack.id); toast({ title: t('toast.approved'), description: prospect.name }); }}
              >
                <ThumbsUp className="mr-1.5 h-4 w-4" />{t('review.approve')}
              </Button>
            </Guard>
            <Guard blocked={!!decBlock} reason={decBlock ?? undefined}>
              <Button variant="outline" disabled={!!decBlock} data-testid="button-reject-pack" className="border-destructive/40 text-destructive hover:bg-destructive/5" onClick={() => setRejectOpen(true)}>
                <ThumbsDown className="mr-1.5 h-4 w-4" />{t('review.reject')}
              </Button>
            </Guard>
          </div>
          {subBlock && pack.status === 'draft' && <p className="mt-2.5 text-[11.5px] text-muted-foreground" data-testid="text-submit-blocker">{subBlock}</p>}
          {pack.status === 'rejected' && <p className="mt-2.5 text-[11.5px] text-muted-foreground">{t('review.rejectedHint')}</p>}
        </Panel>
      </div>
      <div className="space-y-4">
        <Panel title={t('review.eligibility')} bodyClassName="p-0">
          <ul className="divide-y divide-border/60">
            {PEOPLE.map((p) => {
              const e = eligibility(pack, p.id);
              return (
                <li key={p.id} className="flex items-center gap-2.5 px-4 py-2.5" data-testid={`eligibility-${p.id}`}>
                  <PersonAvatar id={p.id} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-medium">{p.firstName} {p.lastName}{p.id === me && <span className="ml-1 text-muted-foreground">({t('common.you')})</span>}</div>
                    <div className="truncate text-[11px] text-muted-foreground">
                      {e.eligible ? t(`role.${p.role}`) : e.reason === 'role' ? t('elig.role', { role: t(`role.${p.role}`) }) : t(e.reason === 'sodEdited' ? 'elig.sodEdited' : 'elig.sodCreated')}
                    </div>
                  </div>
                  {e.eligible ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[hsl(var(--st-approved-bg))] px-2 py-0.5 text-[10.5px] font-semibold text-[hsl(var(--st-approved))]"><ShieldCheck className="h-3 w-3" />{t('elig.eligible')}</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-semibold text-muted-foreground"><XCircle className="h-3 w-3" />{t('elig.notEligible')}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel title={t('review.timeline')}>
          <ol className="relative space-y-3">
            <span className="absolute bottom-2 left-[7px] top-2 w-px bg-border" />
            {[...pack.history].reverse().map((h, idx) => (
              <li key={idx} className="relative flex gap-3">
                <span className={cn('relative z-10 mt-1 h-[15px] w-[15px] shrink-0 rounded-full border-2 border-card', idx === 0 ? 'bg-primary' : 'bg-muted-foreground/40')} />
                <div className="min-w-0">
                  <div className="flex items-center gap-2"><StatusBadge status={h.status} /></div>
                  <div className="mt-0.5 text-[11.5px] text-muted-foreground">{personName(h.by)} · {fmtDateTime(h.at)}</div>
                  {h.reason && <div className="mt-1 rounded-md border border-destructive/20 bg-destructive/5 px-2 py-1 text-[12px]">{h.reason}</div>}
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-3 flex items-center gap-1.5 border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
            <CheckCircle2 className="h-3 w-3" />{t('review.createdBy', { created: personName(pack.createdBy), edited: personName(pack.lastEditedBy) })}
          </div>
        </Panel>
      </div>
      <RejectDialog open={rejectOpen} onOpenChange={setRejectOpen} prospectName={prospect.name}
        onReject={(reason) => {
          rejectPack(pack.id, reason);
          setRejectOpen(false);
          toast({ title: t('toast.rejected'), description: prospect.name, variant: 'destructive' });
        }}
      />
    </div>
  );
}

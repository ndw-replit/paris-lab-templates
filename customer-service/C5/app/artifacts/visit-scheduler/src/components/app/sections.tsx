import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  CircleDashed,
  Clock,
  FileText,
  Link2,
  Mail,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Unlink,
  X,
  XCircle,
} from 'lucide-react';
import { useDraftGapResolution } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { brand } from '@/config/brand';
import { DAY_DATES, SCHEDULABLE_DATES, TODAY } from '@/data/seed';
import { useStore } from '@/domain/store';
import { addDays } from '@/domain/matching';
import { decideGate, editGate, lockGate, roleGate, submitGate, type Gate } from '@/domain/permissions';
import type { CoverOption, CoverType, Proposal } from '@/domain/types';
import { fmtDate, fmtStamp } from '@/i18n';
import type { TKey } from '@/i18n/translations';
import { GatedButton, KV, Mono, RefOnlyNote, StatusBadge } from './common';
import { useLabels, type VisitRow } from './model';

const both = (a: Gate, b: Gate): Gate => (a.ok ? b : a);

/* ------------------------------------------------------------------ */
export function WorkflowTrack({ p }: { p: Proposal }) {
  const { t, personName, lang } = useLabels();
  const steps: { key: string; label: string; done: boolean; current: boolean; who?: string; tone?: 'ok' | 'bad' }[] = [
    { key: 'draft', label: t('status_Draft'), done: true, current: p.status === 'Draft', who: `${personName(p.createdBy)} · ${fmtStamp(lang, p.createdAt).split('· ')[1]}` },
    {
      key: 'sub',
      label: t('status_Submitted'),
      done: !!p.submittedAt && p.status !== 'Draft',
      current: p.status === 'Submitted',
      who: p.submittedBy && p.status !== 'Draft' ? `${personName(p.submittedBy)} · ${p.submittedAt?.slice(11, 16)}` : undefined,
    },
    {
      key: 'dec',
      label: p.status === 'Rejected' ? t('status_Rejected') : t('status_Approved'),
      done: p.status === 'Approved' || p.status === 'Rejected',
      current: p.status === 'Approved' || p.status === 'Rejected',
      who: p.decidedBy ? `${personName(p.decidedBy)} · ${p.decidedAt?.slice(11, 16)}` : undefined,
      tone: p.status === 'Rejected' ? 'bad' : 'ok',
    },
  ];
  return (
    <ol className="grid grid-cols-3 gap-2" data-testid="workflow-track">
      {steps.map((s, i) => (
        <li key={s.key} className="relative">
          <div className={cn('mb-2 h-1 rounded-full transition-colors duration-500', s.done ? (s.tone === 'bad' ? 'bg-destructive' : i === 2 ? 'bg-success' : 'bg-primary') : 'bg-border')} />
          <div className="flex items-center gap-1.5 text-[12px] font-medium">
            {s.done ? (
              s.tone === 'bad' ? <XCircle className="size-3.5 text-destructive" /> : <CheckCircle2 className={cn('size-3.5', i === 2 ? 'text-success' : 'text-primary')} />
            ) : (
              <CircleDashed className="size-3.5 text-muted-foreground" />
            )}
            <span className={cn(s.current ? 'text-foreground' : 'text-muted-foreground')}>{s.label}</span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{s.who ?? t('not_yet')}</p>
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------ */
export function ProposalMeta({ p }: { p: Proposal }) {
  const { t, personName, lang } = useLabels();
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
      <KV label={t('maker')}>
        <span data-testid="text-maker">{personName(p.createdBy)}</span>
      </KV>
      <KV label={t('last_edited')}>
        <span data-testid="text-last-edited">{t('by_at', { name: personName(p.lastEditedBy), time: fmtStamp(lang, p.lastEditedAt) })}</span>
      </KV>
      <KV label={t('submitted_by')}>{p.submittedBy && p.status !== 'Draft' ? t('by_at', { name: personName(p.submittedBy), time: fmtStamp(lang, p.submittedAt ?? '') }) : t('none')}</KV>
      <KV label={t('decided_by')}>{p.decidedBy ? t('by_at', { name: personName(p.decidedBy), time: fmtStamp(lang, p.decidedAt ?? '') }) : t('none')}</KV>
      {p.rejectionReason && (
        <KV label={t('rejection_reason')} className="col-span-2">
          <span className="text-destructive">{p.rejectionReason}</span>
        </KV>
      )}
    </dl>
  );
}

/* ------------------------------------------------------------------ */
export function ScheduleEditor({ row, compact = false }: { row: VisitRow; compact?: boolean }) {
  const { t, lang } = useLabels();
  const { person, updateProposal } = useStore();
  const { toast } = useToast();
  const p = row.proposal;
  const [date, setDate] = useState(p.proposedDate);
  const [time, setTime] = useState(p.proposedTime ?? '');
  const [seq, setSeq] = useState(String(p.sequence));
  const gate = editGate(person.role, 'edit_time', p);
  const dirty = date !== p.proposedDate || (time || null) !== p.proposedTime || Number(seq) !== p.sequence;
  const saveGate = both(gate, dirty ? { ok: true } : { ok: false, reason: 'why_no_changes' });
  const dates = SCHEDULABLE_DATES.includes(p.proposedDate) ? SCHEDULABLE_DATES : [p.proposedDate, ...SCHEDULABLE_DATES];
  const save = () => {
    const n = updateProposal(p.id, { proposedDate: date, proposedTime: time || null, sequence: Math.max(1, Number(seq) || 1) });
    if (n) toast({ title: t('toast_saved'), description: t('toast_saved_d', { id: p.id }) });
  };
  return (
    <div className={cn('grid gap-3', compact ? 'grid-cols-1' : 'grid-cols-[1.4fr_1fr_0.7fr]')}>
      <label className="grid gap-1">
        <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{t('proposed_date')}</span>
        <Select value={date} onValueChange={setDate} disabled={!gate.ok}>
          <SelectTrigger className="h-8 bg-card text-[13px]" data-testid="select-proposed-date">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {dates.map((d) => (
              <SelectItem key={d} value={d}>
                {fmtDate(lang, d, true)}
                {d === TODAY ? ` · ${t('today_tag')}` : d < TODAY ? ` · ${t('past_day')}` : ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </label>
      <label className="grid gap-1">
        <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{t('proposed_time')}</span>
        <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} disabled={!gate.ok} className="h-8 bg-card text-[13px]" data-testid="input-proposed-time" />
      </label>
      <label className="grid gap-1">
        <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{t('sequence')}</span>
        <Input type="number" min={1} max={9} value={seq} onChange={(e) => setSeq(e.target.value)} disabled={!gate.ok} className="h-8 bg-card text-[13px]" data-testid="input-sequence" />
      </label>
      <div className={cn('flex items-center justify-between gap-3', !compact && 'col-span-3')}>
        <p className="text-[11px] text-muted-foreground">{t('time_hint')}</p>
        <GatedButton gate={saveGate} size="sm" onClick={save} data-testid="button-save-schedule">
          {t('save_changes')}
        </GatedButton>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
export function EvidenceList({ row }: { row: VisitRow }) {
  const { t, skillCap, reasonText, capText } = useLabels();
  const tech = row.tech;
  const skillOk = row.gap ? false : !!tech?.skills.includes(row.req.skill);
  const areaOk = row.gap ? false : tech?.area === row.req.area;
  const item = (ok: boolean | 'warn', label: string, sub?: string) => (
    <li className="flex items-start gap-2.5 py-2">
      <span
        className={cn(
          'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full',
          ok === true && 'bg-success-soft text-success',
          ok === false && 'bg-danger-soft text-destructive',
          ok === 'warn' && 'bg-warn-soft text-warn',
        )}
      >
        {ok === true ? <Check className="size-3" strokeWidth={3} /> : ok === false ? <X className="size-3" strokeWidth={3} /> : <Clock className="size-3" />}
      </span>
      <div className="min-w-0">
        <p className="text-[13px] font-medium">{label}</p>
        {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
      </div>
    </li>
  );
  return (
    <div>
      <ul className="divide-y divide-border/70" data-testid="list-evidence">
        {item(skillOk, t('ev_skill', { skill: skillCap(row.req.skill) }), tech ? `${tech.name} · ${tech.skills.map(skillCap).join(', ')}` : reasonText(row))}
        {item(areaOk, t('ev_area', { area: row.req.area }), tech ? `${tech.name} · ${tech.area}` : undefined)}
        {item('warn', t('ev_capacity'), `${t('ev_capacity_d')} ${row.gap ? '' : capText(row)}`)}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
export function CandidateList({ row }: { row: VisitRow }) {
  const { t, skillCap } = useLabels();
  const { person, updateProposal } = useStore();
  const { toast } = useToast();
  const gate = editGate(person.role, 'choose_candidate', row.proposal);
  return (
    <ul className="space-y-2" data-testid="list-candidates">
      {row.eligible.map((tech, i) => {
        const chosen = row.proposal.technicianId === tech.id;
        return (
          <li
            key={tech.id}
            className={cn('flex items-center gap-3 rounded-md border px-3 py-2.5 transition-colors', chosen ? 'border-primary/40 bg-primary-soft/60' : 'border-border bg-card')}
          >
            <div className="flex size-8 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">{tech.name.split(' ').map((s) => s[0]).join('')}</div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium">
                {tech.name} <Mono className="text-muted-foreground">{tech.id}</Mono>
              </p>
              <p className="text-xs text-muted-foreground">
                {tech.area} · {tech.skills.map(skillCap).join(', ')}
                {i === 0 && !row.proposal.manualChoice ? ` · ${t('suggested')}` : ''}
              </p>
            </div>
            {chosen ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                <Check className="size-3.5" /> {t('chosen')}
              </span>
            ) : (
              <GatedButton
                gate={gate}
                size="sm"
                variant="outline"
                data-testid={`button-choose-${tech.id}`}
                onClick={() => {
                  updateProposal(row.proposal.id, { technicianId: tech.id, manualChoice: true });
                  toast({ title: t('toast_candidate', { name: tech.name, id: row.proposal.id }), description: t('toast_candidate_d') });
                }}
              >
                {t('choose')}
              </GatedButton>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
export function OutOfAreaList({ row }: { row: VisitRow }) {
  const { t, skillCap } = useLabels();
  if (!row.outOfArea.length)
    return (
      <p className="flex items-center gap-2 rounded-md border border-dashed border-border px-3 py-2.5 text-xs text-muted-foreground">
        <AlertTriangle className="size-3.5 text-warn" />
        {t('no_holder')}
      </p>
    );
  return (
    <ul className="space-y-1.5" data-testid="list-out-of-area">
      {row.outOfArea.map((tech) => (
        <li key={tech.id} className="rounded-md border border-dashed border-border bg-muted/40 px-3 py-2">
          <p className="text-[13px] font-medium text-muted-foreground">
            {tech.name} – {tech.area} <span className="text-[11px]">· {tech.skills.map(skillCap).join(', ')}</span>
          </p>
          <p className="text-[11px] text-muted-foreground">{t('outside_area')}</p>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
const defaultCover = (row: VisitRow): CoverType => (row.req.skill === 'lift' ? 'lift_subcontractor' : 'annecy_electrical');

export function GapCoverForm({ row }: { row: VisitRow }) {
  const { t, personName, lang } = useLabels();
  const { person, updateProposal, ws } = useStore();
  const { toast } = useToast();
  const p = row.proposal;
  const [coverType, setCoverType] = useState<CoverType>(p.coverType ?? defaultCover(row));
  const [option, setOption] = useState<CoverOption>(p.coverOption ?? 'external');
  const [crossTech, setCrossTech] = useState<string>(p.crossAreaTechId ?? '');
  const [text, setText] = useState(p.coverRequestText);
  const [notes, setNotes] = useState(p.coverNotes);
  const gate = editGate(person.role, 'record_gap', p);
  const isElec = coverType === 'annecy_electrical';
  const patch = {
    coverType,
    coverOption: isElec ? option : null,
    crossAreaTechId: isElec && option === 'crossarea' ? crossTech || null : null,
    coverRequestText: text,
    coverNotes: notes,
  };
  const dirty =
    patch.coverType !== p.coverType ||
    patch.coverOption !== p.coverOption ||
    patch.crossAreaTechId !== p.crossAreaTechId ||
    text !== p.coverRequestText ||
    notes !== p.coverNotes;
  const save = () => {
    const n = updateProposal(p.id, patch);
    if (n) toast({ title: t('toast_saved'), description: t('toast_saved_d', { id: p.id }) });
  };
  return (
    <div className="space-y-3" data-testid="form-gap-cover">
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1">
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{t('cover_type')}</span>
          <Select value={coverType} onValueChange={(v) => setCoverType(v as CoverType)} disabled={!gate.ok}>
            <SelectTrigger className="h-8 bg-card text-[13px]" data-testid="select-cover-type">
              <SelectValue placeholder={t('choose_cover')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="lift_subcontractor">{t('cover_lift_subcontractor')}</SelectItem>
              <SelectItem value="annecy_electrical">{t('cover_annecy_electrical')}</SelectItem>
            </SelectContent>
          </Select>
        </label>
        {isElec && (
          <label className="grid gap-1">
            <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{t('cover_option')}</span>
            <Select value={option} onValueChange={(v) => setOption(v as CoverOption)} disabled={!gate.ok}>
              <SelectTrigger className="h-8 bg-card text-[13px]" data-testid="select-cover-option">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="external">{t('cover_option_external')}</SelectItem>
                <SelectItem value="crossarea">{t('cover_option_crossarea')}</SelectItem>
              </SelectContent>
            </Select>
          </label>
        )}
      </div>
      {isElec && option === 'crossarea' && (
        <div className="rounded-md border border-warn/30 bg-warn-soft/60 p-3">
          <label className="grid gap-1">
            <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-warn">{t('cross_tech')}</span>
            <Select value={crossTech} onValueChange={setCrossTech} disabled={!gate.ok}>
              <SelectTrigger className="h-8 bg-card text-[13px]" data-testid="select-cross-tech">
                <SelectValue placeholder={t('choose_tech')} />
              </SelectTrigger>
              <SelectContent>
                {ws.technicians
                  .filter((x) => x.skills.includes('electrical') && x.area !== row.req.area)
                  .map((x) => (
                    <SelectItem key={x.id} value={x.id}>
                      {x.name} – {x.area}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </label>
          <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-warn">
            <ShieldAlert className="size-3.5" /> {t('cross_area_flag')}
          </p>
        </div>
      )}
      <label className="grid gap-1">
        <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{t('cover_request')}</span>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={!gate.ok}
          rows={4}
          placeholder={t('write_here')}
          className="bg-card text-[13px] leading-relaxed"
          data-testid="textarea-cover-request"
        />
      </label>
      <label className="grid gap-1">
        <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{t('cover_notes')}</span>
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} disabled={!gate.ok} rows={2} placeholder={t('write_here')} className="bg-card text-[13px]" data-testid="textarea-cover-notes" />
      </label>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] text-muted-foreground">{t('cover_proposal_only')}</p>
        <GatedButton gate={both(gate, dirty ? { ok: true } : { ok: false, reason: 'why_no_changes' })} size="sm" onClick={save} data-testid="button-save-cover">
          {t('save_changes')}
        </GatedButton>
      </div>
      <GapAiPanel
        row={row}
        makerNotes={notes}
        onSaved={(cover) => {
          setText(cover);
          if (!p.coverType) updateProposal(p.id, { coverType });
        }}
      />
      {p.managerReview && (
        <p className="flex items-center gap-1.5 text-xs text-success">
          <ShieldCheck className="size-3.5" />
          {t('reviewed_by', { name: personName(p.managerReview.by), time: fmtStamp(lang, p.managerReview.at) })}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
type ApiErr = { data?: { error?: string } | null; message?: string; status?: number };

export function GapAiPanel({ row, makerNotes, onSaved }: { row: VisitRow; makerNotes: string; onSaved?: (cover: string) => void }) {
  const { t, lang, reasonText, slotLong } = useLabels();
  const { person, ws, recordAiDraft, updateProposal } = useStore();
  const { toast } = useToast();
  const mutation = useDraftGapResolution();
  const [draft, setDraft] = useState<{ cover: string; update: string; model: string; at: string } | null>(null);
  const p = row.proposal;
  const gate = editGate(person.role, 'ai_draft', p);

  const run = () => {
    const changed = p.proposedDate !== DAY_DATES[row.req.day];
    mutation.mutate(
      {
        data: {
          language: lang,
          companyName: brand.companyName,
          requestId: row.req.id,
          site: row.req.site,
          area: row.req.area,
          skillNeeded: row.req.skill,
          preferredSlot: slotLong(row.req),
          proposedTime: changed || p.proposedTime ? `${fmtDate(lang, p.proposedDate, true)}${p.proposedTime ? ` ${p.proposedTime}` : ''}` : null,
          gapReason: reasonText(row),
          technicians: ws.technicians.map((x) => ({ techId: x.id, name: x.name, area: x.area, skills: x.skills })),
          operationsContext: ws.opsRequests.map(
            (o) => `${o.id} · ${o.type === 'subcontractor' ? 'Subcontractor booking' : 'Overtime request'} · EUR ${o.amountEur} · ${o.site} · ${o.status} — reference only, not approved spend and not evidence of funded cover`,
          ),
          makerNotes: makerNotes.trim() || null,
        },
      },
      {
        onSuccess: (d) => {
          setDraft({ cover: d.coverRequest, update: d.customerUpdate, model: d.model, at: d.generatedAt });
          recordAiDraft(p.id, d.model);
          toast({ title: t('toast_ai'), description: t('toast_ai_d', { id: p.id }) });
        },
      },
    );
  };

  const err = mutation.error as unknown as ApiErr | null;
  const errMsg = err ? err.data?.error || err.message || '' : '';
  const saveGate = both(gate, lockGate(p));

  return (
    <div className="overflow-hidden rounded-lg border border-primary/15 bg-gradient-to-b from-primary-soft/70 to-card" data-testid="panel-ai">
      <div className="flex items-start justify-between gap-3 px-3.5 py-3">
        <div className="flex gap-2.5">
          <span className="mt-0.5 flex size-6 items-center justify-center rounded-md bg-primary text-accent">
            <Sparkles className="size-3.5" />
          </span>
          <div>
            <p className="text-[13px] font-semibold">{t('ai_title')}</p>
            <p className="text-xs text-muted-foreground">{t('ai_sub')}</p>
          </div>
        </div>
        <GatedButton gate={gate} size="sm" onClick={run} disabled={mutation.isPending} data-testid="button-ai-draft">
          <Sparkles />
          {draft ? t('ai_redraft') : t('ai_button')}
        </GatedButton>
      </div>
      {mutation.isPending && (
        <div className="space-y-2 border-t border-primary/10 px-3.5 py-3" data-testid="ai-loading">
          <p className="flex items-center gap-2 text-xs text-primary">
            <span className="size-1.5 animate-pulse rounded-full bg-accent-strong" />
            {t('ai_loading')}
          </p>
          <Skeleton className="h-3 w-11/12 bg-primary/10" />
          <Skeleton className="h-3 w-9/12 bg-primary/10" />
          <Skeleton className="h-3 w-10/12 bg-primary/10" />
        </div>
      )}
      {!mutation.isPending && err && (
        <div className="flex items-start justify-between gap-3 border-t border-destructive/20 bg-danger-soft/70 px-3.5 py-3" data-testid="ai-error">
          <div className="flex gap-2">
            <AlertTriangle className="mt-0.5 size-4 text-destructive" />
            <div>
              <p className="text-[13px] font-medium text-destructive">{t('ai_error')}</p>
              <p className="text-xs text-destructive/80">{errMsg}</p>
            </div>
          </div>
          <Button size="sm" variant="outline" onClick={run} data-testid="button-ai-retry">
            <RotateCcw /> {t('retry')}
          </Button>
        </div>
      )}
      {!mutation.isPending && draft && (
        <div className="space-y-3 border-t border-primary/10 bg-card px-3.5 py-3 rise">
          <label className="grid gap-1">
            <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{t('cover_request')}</span>
            <Textarea rows={6} value={draft.cover} onChange={(e) => setDraft({ ...draft, cover: e.target.value })} className="text-[13px] leading-relaxed" data-testid="textarea-ai-cover" />
          </label>
          <label className="grid gap-1">
            <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{t('customer_update')}</span>
            <Textarea rows={5} value={draft.update} onChange={(e) => setDraft({ ...draft, update: e.target.value })} className="text-[13px] leading-relaxed" data-testid="textarea-ai-update" />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-muted-foreground">
              {t('ai_note')} · <Mono>{t('ai_model', { model: draft.model })}</Mono>
            </p>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => setDraft(null)} data-testid="button-ai-discard">
                {t('ai_discard')}
              </Button>
              <GatedButton
                gate={saveGate}
                size="sm"
                data-testid="button-ai-save"
                onClick={() => {
                  updateProposal(p.id, { coverRequestText: draft.cover, customerUpdateText: draft.update });
                  onSaved?.(draft.cover);
                  setDraft(null);
                  mutation.reset();
                  toast({ title: t('toast_saved'), description: t('toast_saved_d', { id: p.id }) });
                }}
              >
                {t('ai_save')}
              </GatedButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
export function LinkedOps({ row }: { row: VisitRow }) {
  const { t, lang: l } = useLabels();
  const { person, ws, toggleLink } = useStore();
  const { toast } = useToast();
  const gate = editGate(person.role, 'link_ops', row.proposal);
  return (
    <div className="space-y-2">
      <ul className="divide-y divide-border/70 rounded-md border border-border bg-card" data-testid="list-linked-ops">
        {ws.opsRequests.map((o) => {
          const linked = row.proposal.linkedOpsRequestIds.includes(o.id);
          return (
            <li key={o.id} className="flex items-center gap-3 px-3 py-2">
              <Mono className="w-16 shrink-0">{o.id}</Mono>
              <div className="min-w-0 flex-1 text-[12px]">
                <span className="font-medium">{t(`ops_type_${o.type}` as TKey)}</span>
                <span className="text-muted-foreground">
                  {' '}
                  · {o.site} · <span className="num">€{o.amountEur.toLocaleString(l === 'fr' ? 'fr-FR' : 'en-GB')}</span>
                </span>
              </div>
              {linked && <span className="text-[11px] font-medium text-primary">{t('linked')}</span>}
              <GatedButton
                gate={gate}
                size="sm"
                variant="ghost"
                className="h-7 px-2"
                data-testid={`button-link-${o.id}`}
                onClick={() => {
                  const nowLinked = toggleLink(row.proposal.id, o.id);
                  toast({ title: t(nowLinked ? 'toast_link' : 'toast_unlink', { rq: o.id }), description: t('toast_link_d') });
                }}
              >
                {linked ? <Unlink /> : <Link2 />}
                {linked ? t('unlink') : t('link')}
              </GatedButton>
            </li>
          );
        })}
      </ul>
      <RefOnlyNote text={t('ref_only')} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
export function ManagerReviewBox({ row }: { row: VisitRow }) {
  const { t, personName, lang: l } = useLabels();
  const { person, managerReview } = useStore();
  const { toast } = useToast();
  const [note, setNote] = useState(row.proposal.managerReview?.note ?? '');
  const gate = both(roleGate(person.role, 'manager_review'), note.trim() ? { ok: true } : { ok: false, reason: 'why_review_note' });
  const mr = row.proposal.managerReview;
  return (
    <div className="space-y-2" data-testid="box-manager-review">
      {mr && (
        <p className="flex items-center gap-1.5 text-xs text-success">
          <ShieldCheck className="size-3.5" />
          {t('reviewed_by', { name: personName(mr.by), time: fmtStamp(l, mr.at) })}
        </p>
      )}
      <Textarea
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        disabled={!roleGate(person.role, 'manager_review').ok}
        placeholder={t('manager_review_note')}
        className="bg-card text-[13px]"
        data-testid="textarea-manager-review"
      />
      <div className="flex justify-end">
        <GatedButton
          gate={gate}
          size="sm"
          variant="outline"
          data-testid="button-record-review"
          onClick={() => {
            managerReview(row.proposal.id, note.trim());
            toast({ title: t('toast_review'), description: t('toast_saved_d', { id: row.proposal.id }) });
          }}
        >
          <ShieldCheck /> {t('record_review')}
        </GatedButton>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
export function CustomerUpdateEditor({ row }: { row: VisitRow }) {
  const { t } = useLabels();
  const { person, updateProposal } = useStore();
  const { toast } = useToast();
  const p = row.proposal;
  const [text, setText] = useState(p.customerUpdateText);
  const gate = editGate(person.role, 'edit_comm', p);
  return (
    <div className="space-y-2">
      <Textarea
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={!gate.ok}
        placeholder={t('write_here')}
        className="bg-card text-[13px] leading-relaxed"
        data-testid="textarea-customer-update"
      />
      <div className="flex items-center justify-between">
        <p className="text-[11px] text-muted-foreground">{t('customer_update_sub')}</p>
        <GatedButton
          gate={both(gate, text !== p.customerUpdateText ? { ok: true } : { ok: false, reason: 'why_no_changes' })}
          size="sm"
          data-testid="button-save-customer-update"
          onClick={() => {
            updateProposal(p.id, { customerUpdateText: text });
            toast({ title: t('toast_saved'), description: t('toast_saved_d', { id: p.id }) });
          }}
        >
          {t('save_changes')}
        </GatedButton>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
export function reminderInfo(p: Proposal) {
  const planned = addDays(p.proposedDate, -1);
  return { planned, retro: planned < TODAY, prepared: !!p.reminderPreparedAt };
}

export function ReminderEditor({ row, onDone }: { row: VisitRow; onDone?: () => void }) {
  const { t, lang: l, personName } = useLabels();
  const { person, updateProposal, prepareReminder } = useStore();
  const { toast } = useToast();
  const p = row.proposal;
  const info = reminderInfo(p);
  const [text, setText] = useState(p.reminderDraft);
  const roleOk = roleGate(person.role, 'edit_comm');
  const saveGate = both(roleOk, text !== p.reminderDraft ? { ok: true } : { ok: false, reason: 'why_no_changes' });
  const prepGate: Gate = !roleOk.ok
    ? roleOk
    : info.retro
      ? { ok: false, reason: 'why_past_reminder' }
      : info.prepared
        ? { ok: false, reason: 'why_prepared' }
        : !text.trim()
          ? { ok: false, reason: 'why_empty_draft' }
          : { ok: true };
  return (
    <div className="space-y-3" data-testid="editor-reminder">
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="text-muted-foreground">{t('reminder_planned')}:</span>
        <span className="font-medium">{fmtDate(l, info.planned, true)}</span>
        {info.retro ? (
          <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{t('reminder_retro')}</span>
        ) : info.prepared ? (
          <span className="rounded-full border border-success/25 bg-success-soft px-2 py-0.5 text-[11px] font-medium text-success">{t('reminder_prepared')}</span>
        ) : (
          <span className="rounded-full border border-accent-strong/30 bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent-foreground">{t('state_ready')}</span>
        )}
      </div>
      <Textarea
        rows={4}
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={!roleOk.ok}
        placeholder={t('write_here')}
        className="bg-card text-[13px]"
        data-testid="textarea-reminder"
      />
      {info.prepared && p.reminderPreparedBy && (
        <p className="text-xs text-success">{t('reminder_prepared_by', { name: personName(p.reminderPreparedBy), time: fmtStamp(l, p.reminderPreparedAt ?? '') })}</p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-xs text-[11px] text-muted-foreground">{t('reminder_rule')}</p>
        <div className="flex gap-2">
          <GatedButton
            gate={saveGate}
            size="sm"
            variant="outline"
            data-testid="button-save-reminder"
            onClick={() => {
              updateProposal(p.id, { reminderDraft: text });
              toast({ title: t('toast_saved'), description: t('toast_saved_d', { id: p.id }) });
            }}
          >
            {t('save')}
          </GatedButton>
          <GatedButton
            gate={prepGate}
            size="sm"
            data-testid="button-prepare-reminder"
            onClick={() => {
              if (text !== p.reminderDraft) updateProposal(p.id, { reminderDraft: text });
              prepareReminder(p.id);
              toast({ title: t('toast_reminder'), description: t('toast_reminder_d', { id: p.id }) });
              onDone?.();
            }}
          >
            <Mail /> {t('prepare_reminder')}
          </GatedButton>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
export function SubmitBar({ row }: { row: VisitRow }) {
  const { t } = useLabels();
  const { person, submit } = useStore();
  const { toast } = useToast();
  const gate = submitGate(person.role, row.proposal, row.gap);
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/50 px-3.5 py-3">
      <p className="text-xs text-muted-foreground">{t('submit_note')}</p>
      <GatedButton
        gate={gate}
        size="sm"
        tooltipSide="left"
        data-testid="button-submit-proposal"
        onClick={() => {
          submit(row.proposal.id);
          toast({ title: t('toast_submitted', { id: row.proposal.id }), description: t('toast_submitted_d') });
        }}
      >
        <Send /> {row.gap ? t('submit_gap') : t('submit_proposal')}
      </GatedButton>
    </div>
  );
}

/* ------------------------------------------------------------------ */
export function DecisionPanel({ row }: { row: VisitRow }) {
  const { t } = useLabels();
  const { person, approve, reject } = useStore();
  const { toast } = useToast();
  const p = row.proposal;
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const gate = decideGate(person.id, person.role, p);
  return (
    <div className="space-y-3" data-testid="panel-decision">
      <div className="flex items-center gap-3">
        <StatusBadge status={p.status} className="pop" key={p.status} />
        {p.status === 'Approved' && <span className="text-xs font-medium text-success">{t('status_ready')}</span>}
      </div>
      {gate.sod && (
        <div className="flex gap-2.5 rounded-md border border-warn/35 bg-warn-soft px-3 py-2.5" data-testid="notice-sod">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warn" />
          <div>
            <p className="text-[12px] font-semibold text-warn">{t('sod_title')}</p>
            <p className="text-xs text-foreground/80">{t('why_sod')}</p>
          </div>
        </div>
      )}
      <p className="flex gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        <FileText className="mt-0.5 size-3.5 shrink-0" />
        {t('approve_effect')}
      </p>
      {!rejecting ? (
        <div className="flex gap-2">
          <GatedButton
            gate={gate}
            className="flex-1"
            data-testid="button-approve"
            onClick={() => {
              approve(p.id);
              toast({ title: t('toast_approved', { id: p.id }), description: t('toast_approved_d') });
            }}
          >
            <Check /> {t('approve')}
          </GatedButton>
          <GatedButton gate={gate} variant="outline" className="flex-1" data-testid="button-reject" onClick={() => setRejecting(true)}>
            <X /> {t('reject')}
          </GatedButton>
        </div>
      ) : (
        <div className="space-y-2 rounded-md border border-destructive/25 bg-danger-soft/50 p-3 rise">
          <Textarea autoFocus rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('reject_reason_ph')} className="bg-card text-[13px]" data-testid="textarea-reject-reason" />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setRejecting(false)}>
              {t('cancel')}
            </Button>
            <GatedButton
              gate={reason.trim() ? gate : { ok: false, reason: 'why_reason' }}
              size="sm"
              variant="destructive"
              data-testid="button-confirm-reject"
              onClick={() => {
                reject(p.id, reason.trim());
                setRejecting(false);
                toast({ title: t('toast_rejected', { id: p.id }), description: t('toast_rejected_d') });
              }}
            >
              {t('confirm_reject')}
            </GatedButton>
          </div>
        </div>
      )}
    </div>
  );
}

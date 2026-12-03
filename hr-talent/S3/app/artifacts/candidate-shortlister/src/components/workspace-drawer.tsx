import { useEffect, useRef, useState } from 'react';
import { Check, ExternalLink, Sparkles, TriangleAlert } from 'lucide-react';
import { draftAssessment } from '@workspace/api-client-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { GuardedButton } from '@/components/guarded-button';
import { Panel } from '@/components/page-header';
import { DecisionBadge, StatusBadge } from '@/components/badges';
import { ScoreBars, useDeploymentText } from '@/components/deployment-utils';
import { TALENT } from '@/data/seed';
import { useI18n } from '@/i18n/i18n';
import { proposalBrief } from '@/lib/business-rules';
import { fmtDate, fmtDateTime } from '@/lib/format';
import { permissionGate, personById, proposalGate } from '@/lib/permissions';
import { useStore } from '@/store/store';
import type { CandidateCheck, PlanItem } from '@/lib/types';

function CandidateCard({ check, item }: { check: CandidateCheck; item: PlanItem }) {
  const { t, lang } = useI18n();
  const { openPerson } = useStore();
  const selected = item.selected?.person.id === check.person.id;
  return <div className={`border p-4 ${selected ? 'border-primary bg-primary/3' : 'border-border'}`}>
    <div className="flex flex-wrap items-start gap-2">
      <button onClick={() => openPerson(check.person.id)} className="flex-1 text-left text-sm font-semibold text-primary">{check.person.name}<span className="ml-2 font-mono text-[10px] font-normal text-muted-foreground">{check.person.id}</span></button>
      {selected && <span className="flex items-center gap-1 text-[10px] font-semibold text-primary"><Check className="h-3 w-3" />{t('drawer.selected')}</span>}
      <span className={`border px-1.5 py-0.5 text-[10px] ${check.qualified ? 'bg-success-soft text-success' : 'bg-warning-soft text-warning'}`}>{t(check.qualified ? 'drawer.qualified' : 'drawer.gap')}</span>
      <strong className="ml-2 text-sm">{t('common.score', { n: check.score })}</strong>
    </div>
    <p className="mt-2 text-[11px] text-muted-foreground">{t('common.level', { n: check.person.level })} · {t(`country.${check.person.homeCountry}`)} · {t(`mobility.${check.person.mobility}`)}</p>
    <p className="mt-1 text-[11px] text-muted-foreground">{check.person.availability === 'permanent' ? t('people.permanent', { date: fmtDate(check.person.availableFrom, lang) }) : t('people.share', { from: fmtDate(check.person.availableFrom, lang), until: fmtDate(check.person.shareUntil!, lang) })}</p>
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px]">
      {item.role.certifications.map((cert) => <span key={cert} title={t(`cert.${cert}`)} className={check.missingCertifications.includes(cert) ? 'text-warning' : 'text-success'}>{check.missingCertifications.includes(cert) ? '−' : '✓'} {cert}</span>)}
      <span>{t('col.rotation')}: {check.person.preferredRotation === 'Any' ? t('rotation.Any') : check.person.preferredRotation}</span>
      <span>{t('col.languages')}: {check.person.languages.map((l) => t(`language.${l}`)).join(', ')}</span>
    </div>
    {check.levelGap > 0 && <p className="mt-2 text-[11px] font-medium text-warning">{t('drawer.gapLevel', { level: check.person.level, required: item.role.level })}</p>}
    {check.missingCertifications.length > 0 && <p className="mt-1 text-[11px] font-medium text-warning">{t('drawer.gapCert', { certs: check.missingCertifications.join(', ') })}</p>}
    <ScoreBars breakdown={check.breakdown} />
  </div>;
}
function RoleDetail({ item }: { item: PlanItem }) {
  const { t } = useI18n();
  const { openProposal } = useStore();
  const { exclusion, note } = useDeploymentText();
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center gap-2"><DecisionBadge decision={item.decision} /><span className="flex-1 text-xs text-muted-foreground">{note(item)}</span><Button variant="outline" size="sm" onClick={() => openProposal(item.role.id)}>{t('drawer.openProposal')}<ExternalLink className="ml-2 h-3 w-3" /></Button></div>
    <Panel title={t('drawer.requirements')}><div className="p-3 text-xs leading-loose">
      {t('common.level', { n: item.role.level })} · {item.role.certifications.map((c) => t(`cert.${c}`)).join(' · ')}<br />
      {t('col.languages')}: {item.role.language ? t(`language.${item.role.language}`) : t('common.none')} · {t('col.rotation')}: {item.role.rotation}
    </div></Panel>
    <section><h3 className="text-sm font-semibold">{t('drawer.ranked')}</h3><p className="mb-3 mt-1 text-[11px] leading-relaxed text-muted-foreground">{t('drawer.rankingNote')}</p>
      <div className="space-y-3">{item.eligible.map((check) => <CandidateCard key={check.person.id} check={check} item={item} />)}{!item.eligible.length && <div className="border border-warning/30 bg-warning-soft p-4 text-xs text-warning">{t('drawer.noEligible')}</div>}</div>
    </section>
    <section><h3 className="mb-3 text-sm font-semibold">{t('drawer.excluded', { n: item.excluded.length })}</h3><div className="divide-y border">{item.excluded.map((check) => <div key={check.person.id} className="px-3 py-2.5"><p className="text-xs font-medium">{check.person.name}<span className="ml-2 text-[10px] font-normal text-muted-foreground">{t(`jobShort.${check.person.role}`)}</span></p><p className="mt-1 text-[11px] text-muted-foreground">{exclusion(check)}</p></div>)}</div></section>
  </div>;
}
function PersonDetail({ id }: { id: string }) {
  const { t, lang } = useI18n();
  const { plan, openRole } = useStore();
  const { exclusion } = useDeploymentText();
  const person = TALENT.find((p) => p.id === id)!;
  return <div className="space-y-5">
    <div className="grid grid-cols-2 gap-4 border bg-muted/30 p-4 text-xs">
      <div><p className="mb-1 text-[10px] text-muted-foreground">{t('col.level')}</p>{t('common.level', { n: person.level })}</div>
      <div><p className="mb-1 text-[10px] text-muted-foreground">{t('col.home')}</p>{t(`country.${person.homeCountry}`)}</div>
      <div className="col-span-2"><p className="mb-1 text-[10px] text-muted-foreground">{t('col.availability')}</p>{person.availability === 'permanent' ? t('people.permanent', { date: fmtDate(person.availableFrom, lang) }) : t('people.share', { from: fmtDate(person.availableFrom, lang), until: fmtDate(person.shareUntil!, lang) })}</div>
      <div><p className="mb-1 text-[10px] text-muted-foreground">{t('col.mobility')}</p>{t(`mobility.${person.mobility}`)}</div>
      <div><p className="mb-1 text-[10px] text-muted-foreground">{t('col.rotation')}</p>{person.preferredRotation === 'Any' ? t('rotation.Any') : person.preferredRotation}</div>
      <div><p className="mb-1 text-[10px] text-muted-foreground">{t('col.certs')}</p>{person.certifications.length ? person.certifications.map((c) => t(`cert.${c}`)).join(' · ') : t('people.noCerts')}</div>
      <div><p className="mb-1 text-[10px] text-muted-foreground">{t('col.languages')}</p>{person.languages.map((l) => t(`language.${l}`)).join(', ')}</div>
    </div>
    <h3 className="text-sm font-semibold">{t('people.considered')}</h3><p className="text-[11px] text-muted-foreground">{t('people.context')}</p>
    <div className="space-y-3">{plan.map((item) => {
      const check = [...item.eligible, ...item.excluded].find((c) => c.person.id === id)!;
      return <div key={item.role.id} className="border p-3"><button className="text-left text-xs font-semibold text-primary" onClick={() => openRole(item.role.id)}>{item.role.id} · {t(`job.${item.role.role}`)} · {t(`country.${item.role.location}`)}</button>
        {check.eligible ? <><p className="mt-2 text-xs">{t('common.score', { n: check.score })} · {t(check.qualified ? 'drawer.qualified' : 'drawer.gap')}{item.selected?.person.id === id ? ` · ${t('drawer.selected')}` : ''}</p><ScoreBars breakdown={check.breakdown} /></> : <p className="mt-2 text-[11px] text-muted-foreground">{exclusion(check)}</p>}
      </div>;
    })}</div>
  </div>;
}
function ProposalDetail({ item }: { item: PlanItem }) {
  const { t, lang } = useI18n();
  const { ws, person, saveProposal, transition, openRole } = useStore();
  const proposal = ws.proposals[item.role.id];
  const [text, setText] = useState(proposal.text[lang]);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [model, setModel] = useState<string>();
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => { request.current?.abort(); }, []);
  useEffect(() => { setText(proposal.text[lang]); setModel(undefined); }, [proposal.text, lang]);
  const editGate = proposalGate(person, 'draft_proposal', item.role, proposal);
  const aiGate = proposalGate(person, 'run_ai', item.role, proposal);
  const changed = text.trim() !== proposal.text[lang].trim();
  const submitGate = changed ? { allowed: false, reason: 'proposal.unsaved' } : proposalGate(person, 'submit_proposal', item.role, proposal);
  const { note } = useDeploymentText();
  async function generate() {
    if (!aiGate.allowed || busy) return;
    setBusy(true); setError(false);
    const controller = new AbortController(); request.current = controller;
    try {
      const result = await draftAssessment({ language: lang, roleId: item.role.id, brief: proposalBrief(item, lang) }, { signal: controller.signal });
      if (!controller.signal.aborted) { setText(result.text); setModel(result.model); }
    } catch {
      if (!controller.signal.aborted) setError(true);
    } finally { if (!controller.signal.aborted) setBusy(false); }
  }
  const decisionGate = (approve: boolean) => {
    const gate = proposalGate(person, approve ? 'approve_proposal' : 'reject_proposal', item.role, proposal);
    return gate.allowed && !comment.trim() ? { allowed: false, reason: 'proposal.commentRequired' } : gate;
  };
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center gap-2"><DecisionBadge decision={item.decision} /><StatusBadge status={proposal.status} /><span className="ml-auto text-xs font-medium">{item.selected?.person.name ?? t('decision.hireRequest')}</span></div>
    <div className="border bg-muted/30 p-3"><p className="text-xs">{note(item)}</p>{item.selected && <ScoreBars breakdown={item.selected.breakdown} />}<button onClick={() => openRole(item.role.id)} className="mt-3 text-[11px] font-medium text-primary">{t('drawer.ranked')} →</button></div>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-sm font-semibold">{t('proposal.justification')}</h3><p className="mt-1 max-w-[430px] text-[11px] text-muted-foreground">{t('proposal.aiHint')}</p></div><GuardedButton size="sm" variant="outline" gate={aiGate} disabled={busy} onClick={generate} data-testid="button-ai-draft"><Sparkles className="mr-2 h-3.5 w-3.5" />{t(busy ? 'proposal.aiBusy' : 'proposal.ai')}</GuardedButton></div>
    {error && <div className="flex items-center gap-3 border border-destructive/30 bg-danger-soft p-3 text-xs text-destructive" role="alert"><TriangleAlert className="h-4 w-4 shrink-0" /><span className="flex-1">{t('proposal.aiError')}</span><Button size="sm" variant="outline" onClick={generate} disabled={busy || !aiGate.allowed}>{t('common.retry')}</Button></div>}
    {model && <p className="text-[11px] font-medium text-primary">{t('proposal.aiReview')} · {model}</p>}
    <Textarea aria-label={t('proposal.justification')} className="min-h-[215px] text-[13px] leading-relaxed" value={text} disabled={!editGate.allowed || busy} onChange={(e) => setText(e.target.value)} data-testid="input-proposal-text" />
    {!editGate.allowed && <p className="text-[11px] text-muted-foreground">{t(editGate.reason!)}</p>}
    <div className="flex flex-wrap gap-2">
      <GuardedButton gate={editGate} disabled={busy || !changed} size="sm" onClick={() => saveProposal(item.role.id, text, model)} data-testid="button-save-proposal">{t('common.save')}</GuardedButton>
      <GuardedButton gate={submitGate} disabled={busy} size="sm" variant="outline" onClick={() => transition(item.role.id, 'submitted')} data-testid="button-submit-proposal">{t('proposal.submit')}</GuardedButton>
      {proposal.status === 'rejected' && <GuardedButton gate={permissionGate(person, 'draft_proposal', item.role)} size="sm" variant="outline" onClick={() => transition(item.role.id, 'draft')}>{t('proposal.revise')}</GuardedButton>}
    </div>
    <div className="border-t pt-4"><label className="mb-2 block text-xs font-semibold" htmlFor="decision-comment">{t('proposal.comment')}</label><Textarea id="decision-comment" value={comment} onChange={(e) => setComment(e.target.value)} disabled={!proposalGate(person, 'approve_proposal', item.role, proposal).allowed} className="min-h-[75px] text-xs" data-testid="input-approval-comment" />
      <div className="mt-3 flex gap-2"><GuardedButton gate={decisionGate(true)} size="sm" onClick={() => transition(item.role.id, 'approved', comment)} data-testid="button-approve-proposal">{t('proposal.approve')}</GuardedButton><GuardedButton gate={decisionGate(false)} size="sm" variant="outline" onClick={() => transition(item.role.id, 'rejected', comment)} data-testid="button-reject-proposal">{t('proposal.reject')}</GuardedButton></div>
      {(proposal.createdBy === person.id || proposal.lastEditedBy === person.id) && <p className="mt-3 border-l-2 border-warning pl-3 text-[11px] text-warning">{t('deny.sod')}</p>}
      {proposal.rejection && <p className="mt-3 text-xs text-destructive">{proposal.rejection}</p>}
    </div>
    <div className="space-y-1 border-t pt-3 text-[10px] text-muted-foreground">
      <p>{t('proposal.created', { name: personById(proposal.createdBy)!.name })} · {fmtDateTime(proposal.createdAt, lang)}</p>
      <p>{t('proposal.edited', { name: personById(proposal.lastEditedBy)!.name })} · {fmtDateTime(proposal.lastEditedAt, lang)}</p>
      {proposal.decidedBy && <p>{t('proposal.approvedBy', { name: personById(proposal.decidedBy)!.name, date: fmtDateTime(proposal.decidedAt!, lang) })}</p>}
      <p className="pt-2">{t('proposal.review')}</p>
    </div>
  </div>;
}
export function WorkspaceDrawer() {
  const { t, lang } = useI18n();
  const { drawer, closeDrawer, plan, person: actor } = useStore();
  const item = drawer?.kind !== 'person' ? plan.find((p) => p.role.id === drawer?.id) : undefined;
  const person = drawer?.kind === 'person' ? TALENT.find((p) => p.id === drawer.id) : undefined;
  const title = person ? person.name : item ? t('drawer.roleTitle', { id: item.role.id, role: t(`job.${item.role.role}`) }) : '';
  const description = person ? `${person.id} · ${t(`job.${person.role}`)}` : item ? `${t(`country.${item.role.location}`)} · ${fmtDate(item.role.start, lang)} · ${item.role.rotation}` : '';
  return <Sheet open={Boolean(drawer)} onOpenChange={(open) => { if (!open) closeDrawer(); }}><SheetContent className="w-full overflow-y-auto sm:max-w-[820px]" data-testid="workspace-drawer">
    <SheetHeader className="mb-6 border-b pb-4 pr-6"><SheetTitle>{title}</SheetTitle><SheetDescription>{description}</SheetDescription></SheetHeader>
    {drawer?.kind === 'role' && item && <RoleDetail item={item} />}
    {drawer?.kind === 'person' && person && <PersonDetail id={person.id} />}
    {drawer?.kind === 'proposal' && item && <ProposalDetail key={`${item.role.id}-${lang}-${actor.id}`} item={item} />}
  </SheetContent></Sheet>;
}

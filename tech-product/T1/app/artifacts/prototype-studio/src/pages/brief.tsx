import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  FilePlus2,
  FileText,
  GitBranch,
  Link2,
  Lock,
  Plus,
  Save,
  Send,
  ShieldAlert,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { brand } from '@/config/brand';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { AiDraftDialog } from '@/components/ai-draft-dialog';
import { ApprovalBadge, EmptyState, GButton, Guarded, PageHeader, Panel, PersonAvatar, Pill, Satisfaction } from '@/components/kit';
import { useT } from '@/i18n/use-t';
import { blockedBySegregation, roleCan } from '@/lib/permissions';
import { approvalBlockReason, briefLockReason, useCan, useWorkspace, type BriefPatch } from '@/lib/store';
import type { BriefStoryEntry, ProductBrief, ThemeId } from '@/lib/types';
import { cn } from '@/lib/utils';
import { byNewest } from '@/lib/clock';

interface Form {
  title: string;
  goal: string;
  problem: string;
  scope: string;
  outOfScope: string;
  stories: BriefStoryEntry[];
  themeIds: ThemeId[];
  pilotSiteIds: string[];
  durationWeeks: number;
  successMeasure: string;
  risks: string[];
}

const toForm = (b: ProductBrief): Form => ({
  title: b.title,
  goal: b.goal,
  problem: b.problem,
  scope: b.scope,
  outOfScope: b.outOfScope,
  stories: b.stories.map((s) => ({ ...s, acceptanceCriteria: [...s.acceptanceCriteria] })),
  themeIds: [...b.themeIds],
  pilotSiteIds: [...b.pilotSiteIds],
  durationWeeks: b.durationWeeks,
  successMeasure: b.successMeasure,
  risks: [...b.risks],
});

export default function BriefPage() {
  const { data, person } = useWorkspace();
  const { t, f, date } = useT();
  const search = useSearch();
  const [, navigate] = useLocation();
  const { actions } = useWorkspace();
  const [selectedId, setSelectedId] = useState<string>(() => new URLSearchParams(search).get('id') ?? 'BR-001');

  useEffect(() => {
    const id = new URLSearchParams(search).get('id');
    if (id && data.briefs.some((b) => b.id === id)) setSelectedId(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const brief = data.briefs.find((b) => b.id === selectedId) ?? data.briefs[0];
  const approver = data.people.find((p) => roleCan(p.role, 'brief.approve'));
  const queue = useMemo(() => {
    const order = { submitted: 0, draft: 1, rejected: 2, approved: 3 } as const;
    return [...data.briefs].sort((a, b) => order[a.status] - order[b.status] || byNewest(a.updatedAt, b.updatedAt));
  }, [data.briefs]);

  const select = (id: string) => {
    setSelectedId(id);
    navigate(`/brief?id=${id}`, { replace: true });
  };

  return (
    <div>
      <PageHeader
        title={t.brief.title}
        subtitle={f(t.brief.subtitle, { approver: approver?.name ?? '' })}
        actions={
          <GButton
            perm="brief.edit"
            variant="outline"
            onClick={() => {
              const id = actions.createBrief();
              if (id) select(id);
            }}
            data-testid="button-new-brief"
          >
            <FilePlus2 />
            {t.brief.newBrief}
          </GButton>
        }
      />

      <Panel title={t.brief.queue} className="rise" bodyClassName="p-0">
        {queue.length === 0 ? (
          <EmptyState icon={FileText} title={t.brief.noBriefs} compact />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]" data-testid="table-briefs">
              <thead>
                <tr className="border-b border-border/70 bg-muted/30 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-2">{t.brief.colBrief}</th>
                  <th className="px-2 py-2">{t.brief.colAuthor}</th>
                  <th className="px-2 py-2">{t.brief.colVersion}</th>
                  <th className="px-2 py-2">{t.brief.colStatus}</th>
                  <th className="px-4 py-2 text-right">{t.brief.colUpdated}</th>
                </tr>
              </thead>
              <tbody>
                {queue.map((b) => {
                  const author = data.people.find((p) => p.id === b.createdBy);
                  const active = b.id === brief?.id;
                  return (
                    <tr
                      key={b.id}
                      onClick={() => select(b.id)}
                      className={cn('row-hover cursor-pointer border-b border-border/50 last:border-0', active && 'bg-accent/15 hover:bg-accent/20')}
                      data-testid={`row-brief-${b.id}`}
                    >
                      <td className="relative px-4 py-2">
                        {active && <span className="absolute inset-y-1 left-0 w-[3px] rounded-r bg-accent" />}
                        <span className="mr-2 font-mono text-[11px] text-muted-foreground">{b.id}</span>
                        <span className="font-medium">{b.title}</span>
                        {b.aiDrafted && <Sparkles className="ml-1.5 inline size-3 text-[hsl(40_75%_45%)]" />}
                      </td>
                      <td className="px-2 py-2">
                        <span className="flex items-center gap-1.5"><PersonAvatar person={author} size="xs" />{author?.name}</span>
                      </td>
                      <td className="px-2 py-2 tnum">v{b.version}</td>
                      <td className="px-2 py-2"><ApprovalBadge status={b.status} /></td>
                      <td className="px-4 py-2 text-right text-muted-foreground tnum">{date(b.updatedAt, 'dateTime')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {brief && <BriefWorkspace key={`${brief.id}-${brief.version}-${brief.status}-${person.id}`} brief={brief} approverName={approver?.name ?? ''} />}
    </div>
  );
}

function BriefWorkspace({ brief, approverName }: { brief: ProductBrief; approverName: string }) {
  const { data, person, role, lang, actions } = useWorkspace();
  const { t, f, date } = useT();
  const canScope = useCan('brief.pilotScope');
  const [form, setForm] = useState<Form>(() => toForm(brief));
  const lock = briefLockReason(brief, role, lang);
  const editable = !lock;
  const [tab, setTab] = useState<string>(editable ? 'edit' : 'brief');
  const [aiOpen, setAiOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const baseForm = useMemo(() => toForm(brief), [brief]);
  const dirty = JSON.stringify(form) !== JSON.stringify(baseForm);
  const seg = blockedBySegregation(person.id, brief);
  const approveBlock = approvalBlockReason(brief, person.id, role, lang);
  const scopeReason = lock ?? (canScope.allowed ? null : canScope.reason);
  const name = (id?: string) => data.people.find((p) => p.id === id)?.name ?? '';

  const patchFromForm = (): BriefPatch => ({ ...form, title: form.title.trim() || brief.title });
  const save = () => actions.saveBrief(brief.id, patchFromForm());
  const submit = () => {
    if (dirty && !actions.saveBrief(brief.id, patchFromForm(), true)) return;
    actions.submitBrief(brief.id);
  };

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((x) => ({ ...x, [k]: v }));
  const baseline = form.pilotSiteIds.reduce((n, id) => n + (data.buildings.find((b) => b.id === id)?.phoneBookingsPerFortnight ?? 0), 0);

  return (
    <div className="panel mt-4 rise" data-testid="panel-brief-detail">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11.5px] text-muted-foreground">{brief.id}</span>
            <Pill t="slate">v{brief.version}</Pill>
            <ApprovalBadge status={brief.status} />
            {brief.aiDrafted && <Pill t="gold"><Sparkles className="size-3" />{t.brief.aiBadge}</Pill>}
            {dirty && <span className="text-[11.5px] font-medium text-[hsl(36_70%_35%)]">· {t.brief.unsaved}</span>}
          </div>
          <h2 className="mt-1 text-lg font-semibold tracking-tight" data-testid="text-brief-title">{form.title}</h2>
          <div className="text-[11.5px] text-muted-foreground">
            {f(t.brief.preparedBy, { person: name(brief.createdBy) })} · {t.common.updated} {date(brief.updatedAt, 'dateTime')} ({name(brief.updatedBy)})
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {brief.status === 'rejected' && (
            <GButton perm="brief.edit" variant="outline" onClick={() => actions.reviseBrief(brief.id)} data-testid="button-revise">
              <GitBranch />
              {f(t.brief.revise, { version: brief.version + 1 })}
            </GButton>
          )}
          <GButton perm="brief.aiDraft" block={lock && roleCan(role, 'brief.aiDraft') ? lock : null} variant="outline" onClick={() => setAiOpen(true)} data-testid="button-ai-draft">
            <Sparkles className="text-[hsl(40_75%_45%)]" />
            {t.brief.aiDraft}
          </GButton>
          <GButton perm="brief.edit" block={lock} variant="outline" disabled={!dirty} onClick={save} data-testid="button-save-brief">
            <Save />
            {t.brief.save}
          </GButton>
          <GButton perm="brief.submit" block={brief.status !== 'draft' ? f(t.toasts.locked, { status: t.approval[brief.status].toLowerCase() }) : null} onClick={submit} data-testid="button-submit-brief">
            <Send />
            {t.brief.submit}
          </GButton>
          <span className="mx-1 hidden h-6 w-px bg-border lg:block" />
          <GButton block={approveBlock} variant="outline" className="border-[hsl(6_50%_75%)] text-[hsl(6_55%_38%)]" onClick={() => setRejectOpen(true)} data-testid="button-reject">
            <XCircle />
            {t.brief.reject}
          </GButton>
          <GButton block={approveBlock} className="bg-[hsl(158_42%_30%)] border-[hsl(158_42%_26%)] text-white" onClick={() => actions.approveBrief(brief.id)} data-testid="button-approve">
            <Check />
            {t.brief.approve}
          </GButton>
        </div>
      </div>

      <div className="space-y-2 px-5 pt-3">
        {seg && (brief.status === 'submitted' || brief.status === 'draft') && (
          <div className="flex items-start gap-2.5 rounded-md border border-[hsl(40_70%_70%)] bg-[hsl(43_80%_93%)] px-3 py-2 text-[12.5px] text-[hsl(36_70%_24%)]" data-testid="banner-segregation">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" />
            {t.brief.segregation}
          </div>
        )}
        {brief.status === 'submitted' && (
          <div className="flex items-center gap-2.5 rounded-md border border-border bg-muted/40 px-3 py-2 text-[12.5px] text-muted-foreground" data-testid="banner-locked">
            <Lock className="size-4 shrink-0" />
            {f(t.brief.lockedSubmitted, { date: date(brief.submittedAt, 'dateTime'), person: name(brief.submittedBy), approver: approverName })}
          </div>
        )}
        {brief.status === 'approved' && (
          <div className="flex items-center gap-2.5 rounded-md border border-[hsl(158_35%_80%)] bg-[hsl(158_35%_95%)] px-3 py-2 text-[12.5px] text-[hsl(160_45%_22%)]" data-testid="banner-approved">
            <Lock className="size-4 shrink-0" />
            {f(t.brief.lockedApproved, { date: date(brief.decidedAt, 'dateTime'), person: name(brief.decidedBy) })}
          </div>
        )}
        {brief.status === 'rejected' && (
          <div className="flex items-start gap-2.5 rounded-md border border-[hsl(6_50%_82%)] bg-[hsl(8_60%_96%)] px-3 py-2 text-[12.5px] text-[hsl(6_55%_32%)]" data-testid="banner-rejected">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            {f(t.brief.rejectedBanner, { date: date(brief.decidedAt, 'dateTime'), person: name(brief.decidedBy), reason: brief.rejectionReason ?? '' })}
          </div>
        )}
      </div>

      <Tabs value={tab} onValueChange={setTab} className="px-5 pb-5 pt-3">
        <TabsList>
          <TabsTrigger value="edit" data-testid="tab-edit">{t.brief.tabEdit}</TabsTrigger>
          <TabsTrigger value="brief" data-testid="tab-brief">{t.brief.tabBrief}</TabsTrigger>
          <TabsTrigger value="evidence" data-testid="tab-evidence">{t.brief.tabEvidence}</TabsTrigger>
        </TabsList>

        <TabsContent value="edit" className="mt-4">
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="grid content-start gap-4">
              <Field label={t.brief.briefTitle}>
                <Guarded reason={lock} className="w-full"><Input value={form.title} onChange={(e) => set('title', e.target.value)} data-testid="input-brief-title" /></Guarded>
              </Field>
              <Field label={t.brief.goal}>
                <Guarded reason={lock} className="w-full"><Textarea rows={2} value={form.goal} onChange={(e) => set('goal', e.target.value)} data-testid="input-goal" /></Guarded>
              </Field>
              <Field label={t.brief.problem}>
                <Guarded reason={lock} className="w-full"><Textarea rows={3} value={form.problem} onChange={(e) => set('problem', e.target.value)} data-testid="input-problem" /></Guarded>
              </Field>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <Label className="text-xs">{t.brief.topStories} <span className="text-muted-foreground tnum">({form.stories.length}/3)</span></Label>
                  <GButton perm="brief.edit" block={lock} size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setPickerOpen(true)} data-testid="button-link-stories">
                    <Link2 />
                    {t.brief.linkStories}
                  </GButton>
                </div>
                {form.stories.length === 0 ? (
                  <div className="rounded-md border border-dashed border-border">
                    <EmptyState icon={Link2} title={t.brief.noStories} hint={t.brief.noStoriesHint} compact />
                  </div>
                ) : (
                  <ol className="space-y-2">
                    {form.stories.map((s, i) => (
                      <li key={`${s.storyId ?? 'x'}-${i}`} className="flex gap-3 rounded-md border border-border bg-card p-3" data-testid={`brief-story-${i}`}>
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">{i + 1}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[13px] font-semibold">{s.title}</span>
                            {s.storyId && <span className="font-mono text-[10.5px] text-muted-foreground">{s.storyId}</span>}
                          </div>
                          <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">{s.story}</p>
                          <ul className="mt-1.5 space-y-0.5">
                            {s.acceptanceCriteria.map((c, j) => (
                              <li key={j} className="flex gap-1.5 text-[11.5px]"><Check className="mt-0.5 size-3 shrink-0 text-primary/60" />{c}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="flex shrink-0 flex-col gap-0.5">
                          <Guarded reason={lock}>
                            <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={t.common.moveUp} disabled={i === 0} onClick={() => { const a = [...form.stories]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set('stories', a); }} data-testid={`button-story-up-${i}`}><ArrowUp /></Button>
                          </Guarded>
                          <Guarded reason={lock}>
                            <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={t.common.moveDown} disabled={i === form.stories.length - 1} onClick={() => { const a = [...form.stories]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; set('stories', a); }} data-testid={`button-story-down-${i}`}><ArrowDown /></Button>
                          </Guarded>
                          <Guarded reason={lock}>
                            <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={t.common.remove} onClick={() => set('stories', form.stories.filter((_, j) => j !== i))} data-testid={`button-story-remove-${i}`}><X /></Button>
                          </Guarded>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label={t.brief.scope}>
                  <Guarded reason={lock} className="w-full"><Textarea rows={4} value={form.scope} onChange={(e) => set('scope', e.target.value)} data-testid="input-scope" /></Guarded>
                </Field>
                <Field label={t.brief.outOfScope}>
                  <Guarded reason={lock} className="w-full"><Textarea rows={4} value={form.outOfScope} onChange={(e) => set('outOfScope', e.target.value)} data-testid="input-out-of-scope" /></Guarded>
                </Field>
              </div>
              <Field label={t.brief.successMeasure}>
                <Guarded reason={lock} className="w-full"><Textarea rows={2} value={form.successMeasure} onChange={(e) => set('successMeasure', e.target.value)} data-testid="input-success" /></Guarded>
              </Field>
              <div>
                <Label className="text-xs">{t.brief.risks}</Label>
                <div className="mt-1.5 space-y-1.5">
                  {form.risks.map((r, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <span className="mt-2.5 text-[11px] text-muted-foreground tnum">{i + 1}</span>
                      <Guarded reason={lock} className="w-full"><Textarea rows={2} className="min-h-[44px]" value={r} onChange={(e) => set('risks', form.risks.map((x, j) => (j === i ? e.target.value : x)))} placeholder={t.brief.riskHint} data-testid={`input-risk-${i}`} /></Guarded>
                      <Guarded reason={lock}><Button variant="ghost" size="icon" aria-label={t.common.remove} onClick={() => set('risks', form.risks.filter((_, j) => j !== i))}><X /></Button></Guarded>
                    </div>
                  ))}
                  <Guarded reason={lock}>
                    <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => set('risks', [...form.risks, ''])} data-testid="button-add-risk"><Plus />{t.brief.addRisk}</Button>
                  </Guarded>
                </div>
              </div>
            </div>

            <div className="grid content-start gap-4">
              <div className="rounded-md border border-border bg-muted/20">
                <div className="flex items-center justify-between border-b border-border px-3 py-2">
                  <Label className="text-xs">{t.brief.pilotSites}</Label>
                  <span className="text-[11px] text-muted-foreground tnum">{f(t.brief.sitesCount, { count: form.pilotSiteIds.length })}</span>
                </div>
                <ul className="max-h-[360px] overflow-y-auto py-1">
                  {data.buildings.map((b) => {
                    const on = form.pilotSiteIds.includes(b.id);
                    return (
                      <li key={b.id}>
                        <Guarded reason={scopeReason} className="w-full">
                          <button
                            type="button"
                            onClick={() => set('pilotSiteIds', on ? form.pilotSiteIds.filter((x) => x !== b.id) : [...form.pilotSiteIds, b.id])}
                            className={cn('row-hover flex w-full items-center gap-2.5 px-3 py-1.5 text-left disabled:opacity-60', on && 'bg-accent/10')}
                            data-testid={`toggle-site-${b.id}`}
                          >
                            <span
                              aria-hidden
                              className={cn(
                                'flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-primary',
                                on ? 'bg-primary text-primary-foreground' : 'bg-background',
                              )}
                            >
                              {on && <Check className="h-3 w-3" />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[12.5px] font-medium">{b.name}</span>
                              <span className="block text-[11px] text-muted-foreground">{b.region} · {t.siteType[b.siteType]}</span>
                            </span>
                            <span className="text-[11px] text-muted-foreground tnum">{f(t.brief.phonePerFortnight, { count: b.phoneBookingsPerFortnight })}</span>
                          </button>
                        </Guarded>
                      </li>
                    );
                  })}
                </ul>
                <div className="flex items-center justify-between border-t border-border bg-card px-3 py-2 text-[12px]">
                  <span className="font-medium" data-testid="text-baseline">{f(t.brief.baseline, { count: baseline })}</span>
                </div>
              </div>
              <Field label={t.brief.duration}>
                <Guarded reason={scopeReason}>
                  <Input type="number" min={1} max={26} className="w-[120px]" value={form.durationWeeks} onChange={(e) => set('durationWeeks', Math.max(1, Number(e.target.value) || 1))} data-testid="input-duration" />
                </Guarded>
              </Field>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="brief" className="mt-4">
          <ReadView brief={brief} form={form} baseline={baseline} />
        </TabsContent>
        <TabsContent value="evidence" className="mt-4">
          <Evidence brief={brief} themeIds={form.themeIds} stories={form.stories} />
        </TabsContent>
      </Tabs>

      <AiDraftDialog
        open={aiOpen}
        onOpenChange={setAiOpen}
        context={{ themeIds: form.themeIds, pilotSiteIds: form.pilotSiteIds, durationWeeks: form.durationWeeks, successMeasure: form.successMeasure }}
        onApply={(patch) => {
          const ok = actions.applyAiDraft(brief.id, patch);
          if (ok) {
            setForm((x) => ({ ...x, ...(patch as Partial<Form>) }));
            setTab('edit');
          }
          return ok;
        }}
      />
      <RejectDialog open={rejectOpen} onOpenChange={setRejectOpen} brief={brief} />
      <StoryPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        current={form.stories}
        onApply={(entries, themes) => {
          set('stories', entries);
          setForm((x) => ({ ...x, stories: entries, themeIds: Array.from(new Set([...x.themeIds, ...themes])) }));
        }}
      />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}

function ReadView({ brief, form, baseline }: { brief: ProductBrief; form: Form; baseline: number }) {
  const { data } = useWorkspace();
  const { t, f, date } = useT();
  const sites = form.pilotSiteIds.map((id) => data.buildings.find((b) => b.id === id)).filter((b): b is NonNullable<typeof b> => !!b);
  const H = ({ children }: { children: React.ReactNode }) => <h4 className="eyebrow mb-1.5 text-primary/80">{children}</h4>;
  return (
    <article className="mx-auto max-w-[860px] rounded-md border border-border bg-[hsl(40_60%_99%)] px-8 py-7 shadow-[0_10px_30px_-18px_hsl(var(--primary)/0.35)]" data-testid="brief-read-view">
      <header className="flex items-start justify-between gap-4 border-b-2 border-primary pb-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{brand.companyName} · {brief.productName}</div>
          <h3 className="mt-1 text-[22px] font-semibold tracking-tight">{form.title}</h3>
          <div className="mt-1 text-[12px] text-muted-foreground">
            {brief.id} · v{brief.version} · {f(t.brief.preparedBy, { person: data.people.find((p) => p.id === brief.createdBy)?.name ?? '' })} · {date(brief.updatedAt)}
          </div>
        </div>
        <ApprovalBadge status={brief.status} />
      </header>
      <section className="mt-5"><H>{t.brief.goal}</H><p className="text-[14px] font-medium leading-relaxed">{form.goal || '—'}</p></section>
      <section className="mt-4"><H>{t.brief.problem}</H><p className="text-[13px] leading-relaxed text-foreground/85">{form.problem || '—'}</p></section>
      <section className="mt-5">
        <H>{t.brief.topStories}</H>
        {form.stories.length === 0 ? <p className="text-[13px] text-muted-foreground">{t.brief.noStories}</p> : (
          <ol className="grid gap-3">
            {form.stories.map((s, i) => (
              <li key={i} className="grid grid-cols-[28px_1fr] gap-2">
                <span className="text-[20px] font-semibold leading-none text-accent-foreground/30 tnum">{i + 1}</span>
                <div>
                  <div className="text-[13.5px] font-semibold">{s.title}</div>
                  <p className="text-[12.5px] italic text-foreground/75">{s.story}</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[12px]">
                    {s.acceptanceCriteria.map((c, j) => <li key={j}>{c}</li>)}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
      <section className="mt-5 grid gap-5 md:grid-cols-2">
        <div><H>{t.brief.scope}</H><p className="text-[12.5px] leading-relaxed">{form.scope || '—'}</p></div>
        <div><H>{t.brief.outOfScope}</H><p className="text-[12.5px] leading-relaxed">{form.outOfScope || '—'}</p></div>
      </section>
      <section className="mt-5">
        <H>{t.brief.pilotSites} · {f(t.common.weeks, { count: form.durationWeeks })}</H>
        {sites.length === 0 ? <p className="text-[12.5px] text-muted-foreground">{t.brief.noSites}</p> : (
          <table className="w-full text-[12px]">
            <tbody>
              {sites.map((b) => (
                <tr key={b.id} className="border-b border-border/60">
                  <td className="py-1 font-medium">{b.name}</td>
                  <td className="py-1 text-muted-foreground">{b.region}</td>
                  <td className="py-1 text-muted-foreground">{t.siteType[b.siteType]}</td>
                  <td className="py-1 text-right tnum">{b.phoneBookingsPerFortnight}</td>
                </tr>
              ))}
              <tr><td colSpan={3} className="pt-1.5 font-semibold">{f(t.brief.baseline, { count: baseline })}</td><td className="pt-1.5 text-right font-semibold tnum">{baseline}</td></tr>
            </tbody>
          </table>
        )}
      </section>
      <section className="mt-5 rounded-md border-l-4 border-accent bg-accent/15 px-4 py-3">
        <H>{t.brief.successMeasure}</H>
        <p className="text-[14px] font-semibold leading-snug">{form.successMeasure || '—'}</p>
      </section>
      <section className="mt-5">
        <H>{t.brief.risks}</H>
        {form.risks.length === 0 ? <p className="text-[12.5px] text-muted-foreground">{t.brief.noRisks}</p> : (
          <ul className="list-disc space-y-1 pl-4 text-[12.5px]">{form.risks.map((r, i) => <li key={i}>{r}</li>)}</ul>
        )}
      </section>
    </article>
  );
}

function Evidence({ brief, themeIds, stories }: { brief: ProductBrief; themeIds: ThemeId[]; stories: BriefStoryEntry[] }) {
  const { data } = useWorkspace();
  const { t, f, date } = useT();
  const linked = stories.filter((s) => s.storyId).map((s) => data.stories.find((x) => x.id === s.storyId)).filter((s): s is NonNullable<typeof s> => !!s);
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        {themeIds.length === 0 ? (
          <EmptyState icon={FileText} title={t.brief.noEvidence} />
        ) : (
          themeIds.map((id) => {
            const cs = data.comments.filter((c) => c.themeId === id);
            return (
              <div key={id} className="rounded-md border border-border">
                <div className="flex items-center justify-between border-b border-border bg-muted/30 px-3 py-2">
                  <span className="text-[13px] font-semibold">{t.themes[id]}</span>
                  <span className="text-[11.5px] text-muted-foreground tnum">{f(t.common.commentsCount, { count: cs.length })}</span>
                </div>
                <ul className="divide-y divide-border/60">
                  {cs.map((c) => (
                    <li key={c.id} className="flex items-center gap-3 px-3 py-1.5 text-[12px]">
                      <span className="w-12 font-mono text-[11px] text-primary">{c.id}</span>
                      <span className="min-w-0 flex-1 truncate">{c.comment}</span>
                      <Satisfaction value={c.satisfaction} />
                    </li>
                  ))}
                </ul>
              </div>
            );
          })
        )}
      </div>
      <div className="space-y-4">
        <div className="rounded-md border border-border p-3">
          <div className="eyebrow mb-2">{t.brief.evidenceStories}</div>
          {linked.length === 0 ? <p className="text-[12px] text-muted-foreground">{t.brief.noStories}</p> : (
            <ul className="space-y-1.5">
              {linked.map((s) => (
                <li key={s.id} className="text-[12.5px]">
                  <span className="font-mono text-[11px] text-primary">{s.id}</span> {s.title}
                  <span className="block text-[11px] text-muted-foreground">{t.themes[s.themeId]} · {f(t.themeDrawer.linkedComments, { count: s.commentIds.length })}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-md border border-border p-3">
          <div className="eyebrow mb-3">{t.brief.history}</div>
          <ol className="relative space-y-3 border-l border-border pl-4">
            {[...brief.history].reverse().map((h, i) => (
              <li key={i} className="relative">
                <span className="absolute -left-[21px] top-1 size-2.5 rounded-full border-2 border-card bg-primary" />
                <div className="flex items-center gap-2 text-[12px]">
                  <span className="font-semibold tnum">v{h.version}</span>
                  <ApprovalBadge status={h.status} />
                  <span className="text-muted-foreground">{data.people.find((p) => p.id === h.by)?.name}</span>
                </div>
                <div className="text-[11px] text-muted-foreground tnum">{date(h.at, 'dateTime')}</div>
                {h.note && <p className="mt-1 rounded bg-muted/50 px-2 py-1 text-[11.5px] italic">“{h.note}”</p>}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

function RejectDialog({ open, onOpenChange, brief }: { open: boolean; onOpenChange: (o: boolean) => void; brief: ProductBrief }) {
  const { actions } = useWorkspace();
  const { t, f } = useT();
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (open) {
      setReason('');
      setTouched(false);
    }
  }, [open]);
  const invalid = reason.trim().length === 0;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{f(t.brief.rejectTitle, { brief: brief.title, version: brief.version })}</DialogTitle>
          <DialogDescription>{t.brief.rejectBody}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-1.5">
          <Label className="text-xs">{t.brief.rejectReason} *</Label>
          <Textarea rows={4} value={reason} onChange={(e) => setReason(e.target.value)} onBlur={() => setTouched(true)} placeholder={t.brief.rejectHint} data-testid="input-reject-reason" />
          {touched && invalid && <p className="text-[11.5px] text-destructive">{t.brief.rejectHint}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
          <Button
            variant="destructive"
            disabled={invalid}
            onClick={() => {
              if (actions.rejectBrief(brief.id, reason)) onOpenChange(false);
            }}
            data-testid="button-reject-confirm"
          >
            {t.brief.rejectConfirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StoryPicker({
  open,
  onOpenChange,
  current,
  onApply,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  current: BriefStoryEntry[];
  onApply: (entries: BriefStoryEntry[], themes: ThemeId[]) => void;
}) {
  const { data } = useWorkspace();
  const { t, f } = useT();
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => {
    if (open) setPicked(current.map((s) => s.storyId).filter((x): x is string => !!x));
  }, [open, current]);
  const manual = current.filter((s) => !s.storyId);
  const room = 3 - manual.length;
  const apply = () => {
    const keepOrder = current.filter((s) => !s.storyId || picked.includes(s.storyId));
    const existing = new Set(keepOrder.map((s) => s.storyId));
    const added = picked
      .filter((id) => !existing.has(id))
      .map((id) => data.stories.find((s) => s.id === id)!)
      .map((s) => ({ storyId: s.id, title: s.title, story: s.story, acceptanceCriteria: [...s.acceptanceCriteria] }));
    const entries = [...keepOrder, ...added].slice(0, 3);
    const themes = picked.map((id) => data.stories.find((s) => s.id === id)?.themeId).filter((x): x is ThemeId => !!x);
    onApply(entries, themes);
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{t.brief.pickerTitle}</DialogTitle>
          <DialogDescription>{t.brief.pickerBody}</DialogDescription>
        </DialogHeader>
        <ul className="max-h-[50dvh] space-y-1 overflow-y-auto">
          {data.stories.map((s) => {
            const on = picked.includes(s.id);
            const full = !on && picked.length >= room;
            return (
              <li key={s.id}>
                <label className={cn('row-hover flex cursor-pointer items-start gap-3 rounded-md border border-transparent px-2 py-2', on && 'border-accent/60 bg-accent/10', full && 'cursor-not-allowed opacity-50')}>
                  <Checkbox className="mt-0.5" checked={on} disabled={full} onCheckedChange={(v) => setPicked(v ? [...picked, s.id] : picked.filter((x) => x !== s.id))} data-testid={`checkbox-pick-${s.id}`} />
                  <span className="min-w-0">
                    <span className="text-[13px] font-medium"><span className="font-mono text-[11px] text-primary">{s.id}</span> {s.title}</span>
                    <span className="block text-[11.5px] text-muted-foreground">{t.themes[s.themeId]} · {f(t.themeDrawer.linkedComments, { count: s.commentIds.length })}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        {picked.length >= room && <p className="text-[11.5px] text-muted-foreground">{t.toasts.maxStories}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
          <Button onClick={apply} data-testid="button-picker-apply">{f(t.brief.pickerApply, { count: picked.length })}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

import { useMemo, useState } from 'react';
import { useLocation, useParams, useSearch } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle, CheckCircle2, Database, FileText, FlaskConical, Gavel, Plus, RotateCcw, Save, Send, Sparkles, Trash2, XCircle,
} from 'lucide-react';
import { useDraftRefresh } from '@workspace/api-client-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { PageHeader, Panel } from '@/components/app/page-header';
import { GatedButton } from '@/components/app/gated-button';
import { StatusBadge } from '@/components/app/status-badge';
import { Markdown } from '@/components/app/markdown';
import { EmptyState } from '@/components/app/empty-state';
import { ChecklistEditor } from '@/components/app/page-drawer';
import { ApprovalDrawer } from '@/components/app/approval-drawer';
import { ScoreMeter } from '@/components/app/score-meter';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/i18n/use-i18n';
import { brand } from '@/config/brand';
import { baselineContent } from '@/data/seed';
import { deltaOf, deltaPctOf, isFlagged, scoreOf } from '@/lib/metrics';
import { fullName, personById } from '@/lib/people';
import type { PageContent, PageFormat } from '@/lib/types';
import { guardEdit, guardSubmit, latestVersion } from '@/lib/workflow';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/store/workspace';

export default function EditorPage() {
  const params = useParams<{ pageId?: string }>();
  const { data } = useWorkspace();
  const { t } = useI18n();
  const [, setLocation] = useLocation();
  const pageId = params.pageId && data.pages.some((p) => p.id === params.pageId) ? params.pageId : undefined;
  const ordered = [...data.pages].sort((a, b) => deltaPctOf(a) - deltaPctOf(b));

  return (
    <>
      <PageHeader title={t('ed.title')} subtitle={t('ed.subtitle')}
        actions={
          <div className="w-[300px]">
            <p className="mb-1 text-[11px] font-medium text-muted-foreground">{t('ed.pickPage')}</p>
            <Select value={pageId ?? ''} onValueChange={(v) => setLocation(`/editor/${v}`)}>
              <SelectTrigger className="h-8 bg-card font-mono text-xs" data-testid="select-editor-page"><SelectValue placeholder={t('ed.pickTitle')} /></SelectTrigger>
              <SelectContent>{ordered.map((p) => <SelectItem key={p.id} value={p.id} className="font-mono text-xs">{p.url}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        } />
      {pageId ? <EditorWorkspace key={pageId} pageId={pageId} /> : (
        <Panel>
          <EmptyState icon={FileText} title={t('ed.pickTitle')} body={t('ed.pickBody')} />
          <ul className="grid gap-2 px-4 pb-6 md:grid-cols-2 xl:grid-cols-3">
            {ordered.map((p) => {
              const r = data.refreshes.find((x) => x.pageId === p.id);
              return (
                <li key={p.id}>
                  <button type="button" onClick={() => setLocation(`/editor/${p.id}`)} data-testid={`button-pick-${p.id}`}
                    className="flex w-full items-center gap-3 rounded-lg border bg-card px-3 py-3 text-left transition hover:-translate-y-px hover:border-primary/30 hover:shadow-sm">
                    <span className={cn('h-8 w-1 rounded-full', isFlagged(p, 20) ? 'bg-destructive' : 'bg-border')} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-mono text-[12.5px] font-medium text-primary">{p.url}</span>
                      <span className="text-[11px] text-muted-foreground">{p.keyword}</span>
                    </span>
                    <StatusBadge status={r?.status ?? 'monitoring'} />
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
    </>
  );
}

const sameContent = (a: PageContent, b: PageContent) => JSON.stringify(a) === JSON.stringify(b);

function EditorWorkspace({ pageId }: { pageId: string }) {
  const ws = useWorkspace();
  const { data, person, lang } = ws;
  const i = useI18n();
  const { t } = i;
  const { toast } = useToast();
  const search = useSearch();
  const page = data.pages.find((p) => p.id === pageId)!;
  const refresh = data.refreshes.find((r) => r.pageId === pageId);
  const latest = latestVersion(refresh);
  const baseline = useMemo<PageContent>(() => ({ ...baselineContent[pageId], keyword: page.keyword }), [pageId, page.keyword]);
  const savedContent = latest?.content ?? baseline;
  const savedFormat: PageFormat = latest?.format ?? refresh?.format ?? page.type;

  const [content, setContent] = useState<PageContent>(savedContent);
  const [format, setFormat] = useState<PageFormat>(savedFormat);
  const [fromAi, setFromAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [reviewOpen, setReviewOpen] = useState(() => new URLSearchParams(search).get('review') === '1');
  const draft = useDraftRefresh();

  const dirty = !sameContent(content, savedContent) || format !== savedFormat;
  const editCheck = guardEdit(person, refresh);
  const submitCheck = guardSubmit(person, refresh, dirty);
  const ro = !editCheck.allowed;
  const set = <K extends keyof PageContent>(k: K, v: PageContent[K]) => setContent((c) => ({ ...c, [k]: v }));

  const runAi = () => {
    setAiError(null);
    draft.mutate({
      data: {
        language: lang, companyName: brand.companyName, pageUrl: page.url, format, keyword: content.keyword,
        currentTitle: content.title, hypothesis: page.hypothesis, proposedFix: page.proposedFix,
        checklist: page.checklist, traffic: { currentRank: page.currentRank, visitsSep: page.visitsSep, visitsOct: page.visitsOct },
      },
    }, {
      onSuccess: (d) => {
        setContent({ keyword: content.keyword, title: d.title, description: d.description, headings: d.headings, body: d.body, faq: d.faq });
        setFromAi(true);
        ws.recordAiDraft(pageId, d.model);
        toast({ title: t('toast.aiDone'), description: page.url });
      },
      onError: (err) => {
        const e = err as unknown as { data?: { error?: string } | null; message?: string };
        setAiError(e.data?.error || e.message || t('ed.aiFailed'));
      },
    });
  };

  const save = () => {
    const n = ws.saveVersion(pageId, content, format, fromAi);
    setFromAi(false);
    toast({ title: t('toast.saved', { n }), description: page.url });
  };
  const submit = () => { const n = ws.submit(pageId); toast({ title: t('toast.submitted', { n }), description: page.url }); };

  const lastDecision = refresh?.decisions[refresh.decisions.length - 1];
  const aiCheck = editCheck.allowed && !content.keyword.trim() ? { allowed: false, reason: 'reason.noKeyword' as const } : editCheck;

  return (
    <div className="space-y-4">
      {/* Status bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card px-4 py-2.5">
        <span className="font-mono text-[13px] font-semibold text-primary" data-testid="text-editor-url">{page.url}</span>
        <StatusBadge status={refresh?.status ?? 'monitoring'} />
        {refresh && <span className="text-[11px] text-muted-foreground">{t('common.owner')}: {fullName(personById(refresh.ownerId))} · {t('common.dueDate')}: {i.date(refresh.dueDate)}</span>}
        <span className={cn('ml-auto flex items-center gap-1.5 text-[11px]', dirty ? 'text-[hsl(var(--warning))]' : 'text-muted-foreground')} data-testid="text-save-state">
          <span className={cn('h-1.5 w-1.5 rounded-full', dirty ? 'bg-[hsl(var(--warning))]' : 'bg-[hsl(var(--success))]')} />{dirty ? t('ed.unsaved') : t('ed.allSaved')}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <GatedButton check={aiCheck} size="sm" variant="outline" onClick={runAi} disabled={draft.isPending} data-testid="button-ai-draft"
            className="border-accent bg-[hsl(var(--accent-soft))]/60 hover:bg-[hsl(var(--accent-soft))]">
            <Sparkles className={cn('h-3.5 w-3.5 text-[hsl(var(--warning))]', draft.isPending && 'animate-pulse')} />{draft.isPending ? t('ed.aiRunning') : t('ed.aiDraft')}
          </GatedButton>
          <GatedButton check={editCheck} size="sm" variant="outline" onClick={save} disabled={!dirty && !!latest} data-testid="button-save-version"><Save className="h-3.5 w-3.5" />{t('ed.saveVersion')}</GatedButton>
          <GatedButton check={submitCheck} size="sm" onClick={submit} data-testid="button-submit"><Send className="h-3.5 w-3.5" />{t('ed.submit')}</GatedButton>
          {refresh && refresh.submittedVersion && (
            <Button size="sm" variant="secondary" onClick={() => setReviewOpen(true)} data-testid="button-review"><Gavel className="h-3.5 w-3.5" />{t('ed.review')}</Button>
          )}
        </div>
      </div>

      {refresh?.status === 'rejected' && lastDecision?.kind === 'reject' && (
        <Banner tone="neg" icon={XCircle} text={t('ed.rejectedBanner', { name: fullName(personById(lastDecision.by)), reason: lastDecision.reason ?? '' })} />
      )}
      {refresh?.status === 'submitted' && <Banner tone="warn" icon={Send} text={t('ed.submittedBanner', { n: refresh.submittedVersion ?? '' })} />}
      {refresh?.status === 'approved' && lastDecision && <Banner tone="pos" icon={CheckCircle2} text={t('ed.approvedBanner', { n: refresh.submittedVersion ?? '', name: fullName(personById(lastDecision.by)) })} />}

      <AnimatePresence>
        {draft.isPending && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="flex items-center gap-3 rounded-lg border border-accent/60 bg-[hsl(var(--accent-soft))]/50 px-4 py-3" data-testid="status-ai-running">
            <Sparkles className="h-4 w-4 animate-pulse text-[hsl(var(--warning))]" />
            <div className="flex-1"><p className="text-[13px] font-medium">{t('ed.aiRunning')}</p><p className="text-xs text-muted-foreground">{t('ed.aiRunningBody')}</p></div>
          </motion.div>
        )}
        {aiError && !draft.isPending && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3" data-testid="status-ai-error">
            <AlertTriangle className="h-4 w-4 text-destructive" />
            <div className="flex-1"><p className="text-[13px] font-medium text-destructive">{t('ed.aiFailed')}</p><p className="text-xs text-destructive/80">{aiError}</p></div>
            <Button size="sm" variant="outline" onClick={runAi} data-testid="button-ai-retry"><RotateCcw className="h-3.5 w-3.5" />{t('common.retry')}</Button>
          </motion.div>
        )}
        {fromAi && !draft.isPending && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex items-start gap-3 rounded-lg border border-accent bg-[hsl(var(--accent-soft))]/60 px-4 py-3" data-testid="notice-ai-draft">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--warning))]" />
            <p className="text-[13px]">{t('ed.aiNote')}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* Form */}
        <Panel>
          <div className={cn('space-y-4 p-4', draft.isPending && 'pointer-events-none opacity-60')}>
            <div className="grid gap-4 md:grid-cols-[1fr_auto]">
              <Field label={t('ed.keyword')}>
                <Input value={content.keyword} onChange={(e) => set('keyword', e.target.value)} disabled={ro} className="h-9 bg-background" data-testid="input-keyword" />
              </Field>
              <Field label={t('common.format')}>
                <ToggleGroup type="single" value={format} onValueChange={(v) => v && setFormat(v as PageFormat)} disabled={ro} className="h-9 justify-start rounded-md border bg-background p-0.5">
                  <ToggleGroupItem value="article" className="h-8 px-3 text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground" data-testid="toggle-format-article">{t('format.article')}</ToggleGroupItem>
                  <ToggleGroupItem value="landing" className="h-8 px-3 text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground" data-testid="toggle-format-landing">{t('format.landing')}</ToggleGroupItem>
                </ToggleGroup>
              </Field>
            </div>
            {draft.isPending ? <FormSkeleton /> : (
              <>
                <Field label={t('ed.titleField')} hint={t('ed.chars', { n: content.title.length })}>
                  <Input value={content.title} onChange={(e) => set('title', e.target.value)} disabled={ro} className="h-9 bg-background font-medium" data-testid="input-title" />
                </Field>
                <Field label={t('ed.description')} hint={t('ed.chars', { n: content.description.length })}>
                  <Textarea value={content.description} onChange={(e) => set('description', e.target.value)} disabled={ro} rows={2} className="bg-background" data-testid="input-description" />
                </Field>
                <Field label={t('ed.headings')}>
                  <div className="space-y-1.5">
                    {content.headings.length === 0 && <p className="text-xs text-muted-foreground">{t('ed.noHeadings')}</p>}
                    {content.headings.map((h, k) => (
                      <div key={k} className="flex items-center gap-2">
                        <span className="w-6 text-[10px] font-semibold text-muted-foreground">H2</span>
                        <Input value={h} onChange={(e) => set('headings', content.headings.map((x, j) => (j === k ? e.target.value : x)))} disabled={ro} placeholder={t('ed.headingHint')} className="h-8 bg-background text-[13px]" data-testid={`input-heading-${k}`} />
                        <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" disabled={ro} onClick={() => set('headings', content.headings.filter((_, j) => j !== k))} data-testid={`button-remove-heading-${k}`}><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    ))}
                    <Button variant="ghost" size="sm" disabled={ro} onClick={() => set('headings', [...content.headings, ''])} data-testid="button-add-heading"><Plus className="h-3.5 w-3.5" />{t('ed.addHeading')}</Button>
                  </div>
                </Field>
                <Field label={t('ed.body')} hint={t('ed.bodyHint')}>
                  <Textarea value={content.body} onChange={(e) => set('body', e.target.value)} disabled={ro} rows={12} className="bg-background font-mono text-[12.5px] leading-relaxed" data-testid="input-body" />
                </Field>
                <Field label={t('ed.faq')}>
                  <div className="space-y-2">
                    {content.faq.length === 0 && <p className="text-xs text-muted-foreground">{t('ed.noFaq')}</p>}
                    {content.faq.map((f, k) => (
                      <div key={k} className="rounded-md border bg-background p-2.5">
                        <div className="flex items-center gap-2">
                          <Input value={f.question} onChange={(e) => set('faq', content.faq.map((x, j) => (j === k ? { ...x, question: e.target.value } : x)))} disabled={ro} placeholder={t('ed.questionHint')} className="h-8 text-[13px] font-medium" data-testid={`input-faq-q-${k}`} />
                          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" disabled={ro} onClick={() => set('faq', content.faq.filter((_, j) => j !== k))} data-testid={`button-remove-faq-${k}`}><Trash2 className="h-3.5 w-3.5" /></Button>
                        </div>
                        <Textarea value={f.answer} onChange={(e) => set('faq', content.faq.map((x, j) => (j === k ? { ...x, answer: e.target.value } : x)))} disabled={ro} placeholder={t('ed.answerHint')} rows={2} className="mt-2 text-[13px]" data-testid={`input-faq-a-${k}`} />
                      </div>
                    ))}
                    <Button variant="ghost" size="sm" disabled={ro} onClick={() => set('faq', [...content.faq, { question: '', answer: '' }])} data-testid="button-add-faq"><Plus className="h-3.5 w-3.5" />{t('ed.addFaq')}</Button>
                  </div>
                </Field>
              </>
            )}
          </div>
        </Panel>

        {/* Side column */}
        <div className="space-y-4">
          <Panel title={t('ed.preview')}>
            <div className="max-h-[440px] overflow-y-auto p-4 scroll-thin" data-testid="panel-preview">
              {draft.isPending ? <FormSkeleton /> : (
                <article>
                  <p className="font-mono text-[10.5px] text-[hsl(158_40%_32%)]">{brand.emailDomain.replace(/^/, 'www.')}{page.url}</p>
                  <h3 className="mt-0.5 text-[16px] font-semibold leading-snug text-primary">{content.title || '—'}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{content.description || '—'}</p>
                  <div className="my-3 h-px bg-border" />
                  <Markdown source={content.body} />
                  {content.faq.length > 0 && (
                    <div className="mt-4 rounded-md bg-muted/60 p-3">
                      <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('ed.faq')}</p>
                      {content.faq.map((f, k) => <div key={k} className="py-1.5"><p className="text-[13px] font-medium">{f.question}</p><p className="text-[12.5px] text-muted-foreground">{f.answer}</p></div>)}
                    </div>
                  )}
                </article>
              )}
            </div>
          </Panel>

          <Panel title={t('ed.diagnosis')}>
            <div className="space-y-2.5 p-3">
              <div className="rounded-md border bg-background p-3">
                <p className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-primary"><Database className="h-3 w-3" />{t('ed.measuredCause')}</p>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <Mini label={t('col.sep')} v={i.num(page.visitsSep)} />
                  <Mini label={t('col.oct')} v={i.num(page.visitsOct)} />
                  <Mini label={t('col.deltaPct')} v={i.pct(deltaPctOf(page))} neg={deltaOf(page) < 0} />
                  <Mini label={t('dr.currentRank')} v={String(page.currentRank)} />
                </div>
              </div>
              <div className="rounded-md border border-dashed border-accent bg-[hsl(var(--accent-soft))]/40 p-3">
                <p className="mb-1 flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[hsl(32_70%_32%)]"><FlaskConical className="h-3 w-3" />{t('ed.hypothesisCause')}</p>
                <p className="text-[13px] font-medium">{page.hypothesis}</p>
                <p className="mt-1 text-xs text-muted-foreground">{t('dr.proposedFix')}: {page.proposedFix}</p>
              </div>
            </div>
          </Panel>

          <Panel title={t('dr.checklist')} right={<ScoreMeter score={scoreOf(page.checklist)} />}>
            <div className="p-3"><ChecklistEditor pageId={pageId} compact /></div>
          </Panel>

          <Panel title={t('ed.versions')}>
            {!refresh || refresh.versions.length === 0 ? <p className="px-4 py-5 text-xs text-muted-foreground">{t('ed.noVersions')}</p> : (
              <ul className="divide-y">
                {[...refresh.versions].reverse().map((v) => (
                  <li key={v.number} className="flex items-center gap-3 px-4 py-2.5" data-testid={`version-${v.number}`}>
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[hsl(var(--primary-soft))] text-[11px] font-semibold text-primary">v{v.number}</span>
                    <span className="min-w-0 flex-1 text-xs">
                      <span className="block font-medium">{fullName(personById(v.savedBy))}{refresh.submittedVersion === v.number && <span className="ml-2"><StatusBadge status={refresh.status === 'draft' ? 'submitted' : refresh.status} /></span>}</span>
                      <span className="text-muted-foreground">{i.dateTime(v.savedAt)}{v.aiAssisted && ` · ${t('ed.aiAssisted')}`}</span>
                    </span>
                    <Button size="sm" variant="ghost" disabled={ro} onClick={() => { setContent(v.content); setFormat(v.format); toast({ title: t('toast.restored', { n: v.number }) }); }} data-testid={`button-load-version-${v.number}`}>{t('ed.restore')}</Button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
      {refresh && refresh.submittedVersion && <ApprovalDrawer refresh={refresh} open={reviewOpen} onOpenChange={setReviewOpen} />}
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between"><span className="text-[11.5px] font-medium text-muted-foreground">{label}</span>{hint && <span className="text-[10.5px] text-muted-foreground/80 tnum">{hint}</span>}</div>
      {children}
    </div>
  );
}
function Mini({ label, v, neg }: { label: string; v: string; neg?: boolean }) {
  return <div><p className="truncate text-[10px] text-muted-foreground">{label}</p><p className={cn('text-[13px] font-semibold tnum', neg && 'text-destructive')}>{v}</p></div>;
}
function Banner({ tone, icon: Icon, text }: { tone: 'neg' | 'warn' | 'pos'; icon: typeof Send; text: string }) {
  const cls = tone === 'neg' ? 'border-destructive/30 bg-destructive/5 text-destructive' : tone === 'warn' ? 'border-accent bg-[hsl(var(--accent-soft))]/50 text-[hsl(32_70%_28%)]' : 'border-[hsl(var(--success))]/30 bg-[hsl(var(--success))]/5 text-[hsl(var(--success))]';
  return <div className={cn('flex items-center gap-2.5 rounded-lg border px-4 py-2.5 text-[13px] font-medium', cls)} data-testid={`banner-${tone}`}><Icon className="h-4 w-4 shrink-0" />{text}</div>;
}
function FormSkeleton() {
  return <div className="space-y-3">{[60, 90, 40, 100, 100, 70].map((w, k) => <Skeleton key={k} className="h-8" style={{ width: `${w}%` }} />)}</div>;
}

import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  FileSpreadsheet,
  History,
  Inbox,
  PencilLine,
  Rocket,
  RotateCw,
  Scale,
  Send,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useDraftAppSpec } from '@workspace/api-client-react';
import { useApp, personName } from '@/store/store';
import { BRAND } from '@/config/brand';
import { STAFF, TODAY } from '@/data/seed';
import type { AppSpec, Lang, RebuildRequest, SpecItem } from '@/data/types';
import {
  Banner,
  EmptyState,
  Field,
  GuardTip,
  GuardedButton,
  PageHeader,
  Panel,
  RiskScore,
  StatusBadge,
  requestTone,
} from '@/components/common';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { requestGates } from '@/lib/request-rules';
import { APPROVER_NAME, sheetRows, type SheetRow } from '@/lib/metrics';
import { fmtDate, fmtDateTime, nowIso } from '@/lib/format';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const NONE = '__none';

export default function QueuePage() {
  const app = useApp();
  const { state, t, lang, person } = app;
  const search = useSearch();
  const [, setLocation] = useLocation();
  const openId = new URLSearchParams(search).get('request');
  const rows = useMemo(() => sheetRows(state), [state]);

  const items = useMemo(
    () =>
      state.requests
        .map((r) => ({ r, sheet: rows.find((s) => s.id === r.sheetId)! }))
        .filter((x) => x.sheet)
        .sort((a, b) => b.sheet.score - a.sheet.score || b.sheet.hours - a.sheet.hours),
    [state.requests, rows],
  );
  const current = openId ? items.find((x) => x.r.id === openId) : undefined;
  const awaiting = items.filter((x) => x.r.status === 'submitted');

  return (
    <div>
      <PageHeader title={t.req.title} subtitle={t.req.subtitle} />
      {person.role === 'it_director' && awaiting.length > 0 && (
        <div className="mb-4">
          <Banner tone="accent" icon={Scale} testId="banner-awaiting">
            <b>{t.req.awaitingYou}:</b> {awaiting.map((x) => `${x.r.id} ${x.r.appName}`).join(', ')}
          </Banner>
        </div>
      )}
      <Panel title={t.req.order} bodyClassName="p-0">
        {items.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={t.req.emptyTitle}
            body={t.req.emptyBody}
            action={
              <Button size="sm" variant="outline" onClick={() => setLocation('/inventory')}>
                {t.req.openInventory}
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead className="border-b bg-muted/50 text-left text-[11.5px] text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">{t.req.colId}</th>
                  <th className="px-3 py-2 font-medium">{t.req.colApp}</th>
                  <th className="px-3 py-2 font-medium">{t.req.colScore}</th>
                  <th className="px-3 py-2 text-right font-medium">{t.req.colHours}</th>
                  <th className="px-3 py-2 font-medium">{t.req.colOwners}</th>
                  <th className="px-3 py-2 font-medium">{t.req.colMeasures}</th>
                  <th className="px-3 py-2 font-medium">{t.req.colStatus}</th>
                  <th className="px-4 py-2 font-medium">{t.req.colWaiting}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map(({ r, sheet }) => (
                  <motion.tr
                    layout
                    key={r.id}
                    onClick={() => setLocation(`/queue?request=${r.id}`)}
                    className={cn('cursor-pointer align-top transition-colors hover:bg-secondary/60', openId === r.id && 'bg-secondary')}
                    data-testid={`row-request-${r.id}`}
                  >
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[11.5px] text-muted-foreground">{r.id}</td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-foreground">{r.appName}</div>
                      <div className="flex items-center gap-1 text-[11.5px] text-muted-foreground">
                        <FileSpreadsheet className="h-3 w-3" /> {sheet.id} · {sheet.name}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <RiskScore score={sheet.score} band={sheet.band} />
                    </td>
                    <td className="px-3 py-2.5 text-right num">{sheet.hours}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <div>{r.dataOwner}</div>
                      <div className={cn('text-[11.5px]', r.backupOwner ? 'text-muted-foreground' : 'font-medium text-[hsl(4_55%_42%)]')}>{r.backupOwner ?? t.common.notNamed}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 num">
                      <div>
                        {r.hoursBefore} → {r.hoursTarget} {t.common.hPerMonth}
                      </div>
                      <div className="text-[11.5px] text-muted-foreground">
                        {r.errorsBefore} → {r.errorsTarget} {t.req.errorsMeasure.toLowerCase()}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge tone={requestTone[r.status]} testId={`status-${r.id}`}>
                        {t.requestStatus[r.status]}
                      </StatusBadge>
                      {r.liveDate && <div className="mt-1 text-[11px] text-[hsl(155_45%_30%)]">{t.sheetStatus.live}</div>}
                    </td>
                    <td className="px-4 py-2.5 text-[12px]">
                      <NextStep r={r} lang={lang} />
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Sheet open={!!openId} onOpenChange={(o) => !o && setLocation('/queue')}>
        <SheetContent className="w-full overflow-y-auto bg-card p-0 sm:max-w-[820px]">
          {current ? <RequestDrawer r={current.r} sheet={current.sheet} /> : <p className="p-6 text-[13px] text-muted-foreground">{t.errors.recordMissing}</p>}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function NextStep({ r, lang }: { r: RebuildRequest; lang: Lang }) {
  const { t } = useApp();
  if (r.liveDate) return <span className="text-muted-foreground">{t.nextAction.measure}</span>;
  switch (r.status) {
    case 'submitted':
      return <span className="font-medium text-[hsl(35_70%_30%)]" data-testid={`waiting-${r.id}`}>{t.req.waitingFor(APPROVER_NAME)}</span>;
    case 'approved':
      return <span>{r.plannedLive ? t.nextAction.build(fmtDate(r.plannedLive, lang)) : t.nextAction.build_unplanned}</span>;
    case 'rejected':
      return <span className="text-[hsl(4_55%_42%)]">{t.nextAction.resubmit}</span>;
    default:
      return <span>{!r.spec ? t.nextAction.complete_spec : !r.backupOwner ? t.nextAction.name_backup : t.nextAction.submit}</span>;
  }
}

function RequestDrawer({ r, sheet }: { r: RebuildRequest; sheet: SheetRow }) {
  const app = useApp();
  const { t, lang, person, submitRequest } = app;
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const g = requestGates(app, r);
  const [tab, setTab] = useState(r.spec ? 'spec' : 'spec');
  const [decision, setDecision] = useState<null | 'approve' | 'reject'>(null);
  const [liveOpen, setLiveOpen] = useState(false);
  useEffect(() => setTab('spec'), [r.id]);

  return (
    <div>
      <SheetHeader className="border-b bg-background/70 px-6 pb-4 pt-6 text-left">
        <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-muted-foreground">
          <span className="font-mono">{r.id}</span>
          <StatusBadge tone={requestTone[r.status]} testId="drawer-status">
            {t.requestStatus[r.status]}
          </StatusBadge>
          {r.liveDate && <StatusBadge tone="success">{t.sheetStatus.live}</StatusBadge>}
          <span>{t.req.created(personName(r.createdBy), fmtDateTime(r.createdAt, lang))}</span>
        </div>
        <SheetTitle className="text-[20px] text-primary">{r.appName}</SheetTitle>
        <SheetDescription asChild>
          <button
            type="button"
            onClick={() => setLocation(`/inventory?sheet=${sheet.id}`)}
            className="flex items-center gap-1.5 text-left text-[12px] text-muted-foreground hover:text-primary"
            data-testid="link-source-sheet"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> {t.req.source}: {sheet.id} · {sheet.name} <ArrowRight className="h-3 w-3" />
            <span className="ml-1">
              <RiskScore score={sheet.score} band={sheet.band} />
            </span>
          </button>
        </SheetDescription>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <GuardedButton
            gate={g.submit}
            size="sm"
            onClick={() => {
              submitRequest(r.id);
              toast({ title: t.toast.submitted(r.id) });
            }}
            data-testid="button-submit-request"
          >
            <Send /> {t.req.submit}
          </GuardedButton>
          <GuardedButton gate={g.decide} size="sm" className="border-accent bg-accent text-accent-foreground hover:bg-accent/90" onClick={() => setDecision('approve')} data-testid="button-approve-request">
            <BadgeCheck /> {t.req.approve}
          </GuardedButton>
          <GuardedButton gate={g.decide} size="sm" variant="outline" onClick={() => setDecision('reject')} data-testid="button-reject-request">
            <XCircle /> {t.req.reject}
          </GuardedButton>
          <GuardedButton gate={g.live} size="sm" variant="outline" onClick={() => setLiveOpen(true)} data-testid="button-mark-live">
            <Rocket /> {t.req.markLive}
          </GuardedButton>
        </div>
        <div className="mt-3 space-y-2">
          {r.status === 'submitted' && g.sodSelf && (
            <Banner tone="warn" icon={Scale} testId="banner-sod">
              {t.req.sodBanner(personName(person.id))}
            </Banner>
          )}
          {r.status === 'submitted' && r.submittedBy && (
            <Banner tone="accent" icon={Send}>
              {t.req.submitted(personName(r.submittedBy), fmtDateTime(r.submittedAt, lang))} · {t.req.waitingFor(APPROVER_NAME)}
            </Banner>
          )}
          {r.status === 'rejected' && r.decidedBy && (
            <Banner tone="danger" icon={XCircle} testId="banner-rejected">
              {t.req.rejectedBanner(personName(r.decidedBy), r.rejectionReason ?? '')}
            </Banner>
          )}
          {r.status === 'approved' && r.decidedBy && !r.liveDate && (
            <Banner tone="success" icon={BadgeCheck} testId="banner-approved">
              {t.req.decided(t.requestStatus.approved, personName(r.decidedBy), fmtDateTime(r.decidedAt, lang))}. {t.req.approvedBanner}
            </Banner>
          )}
        </div>
      </SheetHeader>
      <Tabs value={tab} onValueChange={setTab} className="px-6 py-4">
        <TabsList className="mb-4">
          <TabsTrigger value="spec" data-testid="tab-spec">{t.req.tabSpec}</TabsTrigger>
          <TabsTrigger value="measures" data-testid="tab-measures">{t.req.tabMeasures}</TabsTrigger>
          <TabsTrigger value="history" data-testid="tab-history">{t.req.tabHistory}</TabsTrigger>
        </TabsList>
        <TabsContent value="spec">
          <SpecTab r={r} sheet={sheet} />
        </TabsContent>
        <TabsContent value="measures">
          <MeasuresTab r={r} />
        </TabsContent>
        <TabsContent value="history">
          <ol className="relative space-y-3 border-l pl-5">
            {[...r.history].reverse().map((h, i) => (
              <li key={i} className="relative text-[12.5px]">
                <span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full border-2 border-card bg-primary" />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="tone tone-info">{t.auditAction[h.action]}</span>
                  {h.from && h.to && (
                    <span className="text-muted-foreground">
                      {t.requestStatus[h.from]} → {t.requestStatus[h.to]}
                    </span>
                  )}
                  {!h.from && h.to && <span className="text-muted-foreground">{t.requestStatus[h.to]}</span>}
                </div>
                <div className="mt-0.5 text-muted-foreground">
                  {personName(h.by)} · {fmtDateTime(h.at, lang)}
                </div>
                {h.note && <div className="mt-0.5">{h.action === 'go_live' ? fmtDate(h.note, lang) : h.note}</div>}
              </li>
            ))}
          </ol>
          {r.history.length === 0 && <EmptyState compact icon={History} title={t.req.historyEmpty} />}
        </TabsContent>
      </Tabs>
      <DecisionDialog r={r} mode={decision} onClose={() => setDecision(null)} />
      <LiveDialog r={r} sheet={sheet} open={liveOpen} onClose={() => setLiveOpen(false)} />
    </div>
  );
}

// ---------- App spec ----------

interface SpecDraft {
  purpose: string;
  pages: string;
  roles: string;
  dataFields: string;
  approvalStep: string;
  retirementChecks: string;
  language: Lang;
  aiModel: string | null;
  aiDraftedAt: string | null;
}
const toLines = (xs: SpecItem[]) => xs.map((x) => `${x.name}: ${x.description}`).join('\n');
const fromLines = (s: string): SpecItem[] =>
  s
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const i = l.indexOf(':');
      return i > 0 ? { name: l.slice(0, i).trim(), description: l.slice(i + 1).trim() } : { name: l, description: '' };
    });
const specToDraft = (s: AppSpec): SpecDraft => ({
  purpose: s.purpose,
  pages: toLines(s.pages),
  roles: toLines(s.roles),
  dataFields: toLines(s.dataFields),
  approvalStep: s.approvalStep,
  retirementChecks: s.retirementChecks.join('\n'),
  language: s.language,
  aiModel: s.aiModel,
  aiDraftedAt: s.aiDraftedAt,
});

function SpecTab({ r, sheet }: { r: RebuildRequest; sheet: SheetRow }) {
  const app = useApp();
  const { t, lang, saveRequest, recordAiDraft } = app;
  const { toast } = useToast();
  const g = requestGates(app, r);
  const [draft, setDraft] = useState<SpecDraft | null>(null);
  const [err, setErr] = useState(false);
  const ai = useDraftAppSpec();
  useEffect(() => {
    setDraft(null);
    setErr(false);
    ai.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r.id]);

  const runAi = () => {
    ai.mutate(
      {
        data: {
          language: lang,
          companyName: BRAND.companyName,
          appName: r.appName,
          spreadsheet: {
            id: sheet.id,
            name: sheet.name,
            department: t.dept[sheet.department],
            owner: sheet.owner,
            backupOwner: r.backupOwner ?? sheet.backupOwner,
            users: sheet.users,
            macrosOrLinks: t.macroKind[sheet.macroKind],
            errors90d: sheet.errors90d,
            hoursPerMonth: sheet.hours,
            criticality: sheet.criticality ? t.criticality[sheet.criticality] : t.notCritical,
            riskScore: sheet.score,
            tabs: sheet.tabs,
            columns: sheet.columns,
            macros: sheet.macros.map((m) => ({ name: m.name, purpose: m.purpose[lang] })),
            issues: sheet.issues.map((i) => ({ date: i.date, description: i.description[lang], impact: i.impact[lang] })),
            usage: sheet.usage.map((u) => ({ team: t.teams[u.team] ?? u.team, frequency: t.frequency[u.frequency], users: u.users })),
          },
        },
      },
      {
        onSuccess: (res) => {
          setDraft({
            purpose: res.purpose,
            pages: toLines(res.pages),
            roles: toLines(res.roles),
            dataFields: toLines(res.dataFields),
            approvalStep: res.approvalStep,
            retirementChecks: res.retirementChecks.join('\n'),
            language: res.language,
            aiModel: res.model,
            // Stamp with the app clock (27 Nov 2026) so the draft matches the rest of the workspace.
            aiDraftedAt: nowIso(),
          });
          setErr(false);
          recordAiDraft(r.id, res.model);
          toast({ title: t.toast.aiDone, description: t.toast.aiDoneBody });
        },
      },
    );
  };

  const errMsg = (() => {
    const e = ai.error as unknown as { data?: { error?: string }; message?: string } | null;
    return e?.data?.error ?? e?.message ?? null;
  })();

  const save = () => {
    if (!draft) return;
    const pages = fromLines(draft.pages);
    const checks = draft.retirementChecks.split('\n').map((x) => x.trim()).filter(Boolean);
    if (!draft.purpose.trim() || pages.length < 3 || checks.length === 0) {
      setErr(true);
      return;
    }
    saveRequest(r.id, {
      spec: {
        purpose: draft.purpose.trim(),
        pages,
        roles: fromLines(draft.roles),
        dataFields: fromLines(draft.dataFields),
        approvalStep: draft.approvalStep.trim(),
        retirementChecks: checks,
        language: draft.language,
        aiModel: draft.aiModel,
        aiDraftedAt: draft.aiDraftedAt,
      },
    });
    setDraft(null);
    toast({ title: t.toast.specSaved(r.id) });
  };

  const aiButton = (
    <GuardedButton gate={g.ai} size="sm" variant="outline" onClick={runAi} disabled={ai.isPending} data-testid="button-draft-ai">
      <Sparkles className={cn(ai.isPending && 'animate-pulse')} /> {r.spec || draft ? t.req.redraftAi : t.req.draftAi}
    </GuardedButton>
  );

  return (
    <div className="space-y-3">
      {ai.isError && (
        <Banner tone="danger" icon={AlertCircle} testId="banner-ai-error">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              <b>{t.req.aiError}</b> {errMsg}
            </span>
            <button type="button" onClick={runAi} className="inline-flex items-center gap-1 font-medium underline" data-testid="button-ai-retry">
              <RotateCw className="h-3.5 w-3.5" /> {t.common.retry}
            </button>
          </div>
        </Banner>
      )}
      {ai.isPending ? (
        <div className="space-y-3 rounded-lg border bg-background/60 p-4" data-testid="state-ai-loading">
          <div className="flex items-center gap-2 text-[12.5px] text-primary">
            <Sparkles className="h-4 w-4 animate-pulse" /> {t.req.drafting}
          </div>
          <Skeleton className="h-12 w-full" />
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
          <Skeleton className="h-16 w-full" />
        </div>
      ) : draft ? (
        <SpecEditor draft={draft} setDraft={setDraft} err={err} onSave={save} onDiscard={() => { setDraft(null); setErr(false); }} />
      ) : r.spec ? (
        <SpecView spec={r.spec} actions={
          <>
            {aiButton}
            <GuardedButton gate={g.edit} size="sm" variant="outline" onClick={() => setDraft(specToDraft(r.spec!))} data-testid="button-edit-spec">
              <PencilLine /> {t.req.editSpec}
            </GuardedButton>
          </>
        } />
      ) : (
        <div className="rounded-lg border border-dashed bg-background/60">
          <EmptyState
            icon={Sparkles}
            title={t.req.noSpecTitle}
            body={t.req.noSpecBody}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {aiButton}
                <GuardedButton
                  gate={g.edit}
                  size="sm"
                  variant="ghost"
                  onClick={() => setDraft({ purpose: '', pages: '', roles: '', dataFields: '', approvalStep: '', retirementChecks: '', language: lang, aiModel: null, aiDraftedAt: null })}
                  data-testid="button-write-spec"
                >
                  {t.req.writeManually}
                </GuardedButton>
              </div>
            }
          />
        </div>
      )}
    </div>
  );
}

function SpecEditor({ draft, setDraft, err, onSave, onDiscard }: { draft: SpecDraft; setDraft: (d: SpecDraft) => void; err: boolean; onSave: () => void; onDiscard: () => void }) {
  const { t, lang } = useApp();
  const set = (k: keyof SpecDraft) => (e: React.ChangeEvent<HTMLTextAreaElement>) => setDraft({ ...draft, [k]: e.target.value });
  return (
    <div className="space-y-3 rounded-lg border bg-background/60 p-4" data-testid="spec-editor">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="tone tone-accent">{t.req.unsaved}</span>
          {draft.aiModel && draft.aiDraftedAt && (
            <span className="text-[11.5px] text-muted-foreground" data-testid="text-ai-stamp">
              {t.req.aiStamp(draft.aiModel, fmtDateTime(draft.aiDraftedAt, lang))}
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={onDiscard} data-testid="button-discard-spec">
            {t.req.discard}
          </Button>
          <Button size="sm" onClick={onSave} data-testid="button-save-spec">
            {t.req.saveSpec}
          </Button>
        </div>
      </div>
      {draft.aiModel && <Banner tone="accent" icon={Sparkles}>{t.req.aiReview}</Banner>}
      {err && <p className="text-[12px] text-destructive">{t.req.specInvalid}</p>}
      <Field label={t.req.purpose}>
        <Textarea rows={3} value={draft.purpose} onChange={set('purpose')} className="bg-card text-[12.5px]" data-testid="input-spec-purpose" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={`${t.req.pages} · ${t.req.lineHint}`}>
          <Textarea rows={6} value={draft.pages} onChange={set('pages')} className="bg-card text-[12px]" data-testid="input-spec-pages" />
        </Field>
        <Field label={`${t.req.rolesTitle} · ${t.req.lineHint}`}>
          <Textarea rows={6} value={draft.roles} onChange={set('roles')} className="bg-card text-[12px]" data-testid="input-spec-roles" />
        </Field>
        <Field label={`${t.req.dataFields} · ${t.req.lineHint}`}>
          <Textarea rows={6} value={draft.dataFields} onChange={set('dataFields')} className="bg-card text-[12px]" data-testid="input-spec-fields" />
        </Field>
        <Field label={`${t.req.retirementChecks} · ${t.req.checksHint}`}>
          <Textarea rows={6} value={draft.retirementChecks} onChange={set('retirementChecks')} className="bg-card text-[12px]" data-testid="input-spec-checks" />
        </Field>
      </div>
      <Field label={t.req.approvalStep}>
        <Textarea rows={2} value={draft.approvalStep} onChange={set('approvalStep')} className="bg-card text-[12.5px]" data-testid="input-spec-approval" />
      </Field>
    </div>
  );
}

function SpecView({ spec, actions }: { spec: AppSpec; actions: React.ReactNode }) {
  const { t, lang } = useApp();
  const list = (title: string, xs: SpecItem[], testId: string) => (
    <Panel title={title} bodyClassName="p-0">
      <ul className="divide-y" data-testid={testId}>
        {xs.map((x, i) => (
          <li key={i} className="px-4 py-2 text-[12.5px]">
            <div className="font-medium text-foreground">{x.name}</div>
            {x.description && <div className="text-muted-foreground">{x.description}</div>}
          </li>
        ))}
      </ul>
    </Panel>
  );
  return (
    <div className="space-y-3" data-testid="spec-view">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11.5px] text-muted-foreground">
          {spec.aiModel && spec.aiDraftedAt && <span className="tone tone-accent mr-2">{t.req.aiStamp(spec.aiModel, fmtDateTime(spec.aiDraftedAt, lang))}</span>}
          {t.req.editedBy(personName(spec.editedBy), fmtDateTime(spec.editedAt, lang))}
        </div>
        <div className="flex gap-2">{actions}</div>
      </div>
      <Panel title={t.req.purpose}>
        <p className="text-[13px] leading-relaxed">{spec.purpose}</p>
      </Panel>
      <div className="grid grid-cols-2 gap-3">
        {list(t.req.pages, spec.pages, 'spec-pages')}
        {list(t.req.rolesTitle, spec.roles, 'spec-roles')}
      </div>
      {list(t.req.dataFields, spec.dataFields, 'spec-fields')}
      <div className="grid grid-cols-2 gap-3">
        <Panel title={t.req.approvalStep}>
          <p className="text-[12.5px]">{spec.approvalStep}</p>
        </Panel>
        <Panel title={t.req.retirementChecks}>
          <ul className="space-y-1.5">
            {spec.retirementChecks.map((c, i) => (
              <li key={i} className="flex gap-2 text-[12.5px]">
                <BadgeCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> {c}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

// ---------- Owners & measures ----------

function MeasuresTab({ r }: { r: RebuildRequest }) {
  const app = useApp();
  const { t, saveRequest } = app;
  const { toast } = useToast();
  const g = requestGates(app, r);
  const init = () => ({
    appName: r.appName,
    dataOwner: r.dataOwner,
    backupOwner: r.backupOwner ?? NONE,
    hoursTarget: String(r.hoursTarget),
    errorsTarget: String(r.errorsTarget),
    plannedLive: r.plannedLive ?? '',
  });
  const [f, setF] = useState(init);
  const [err, setErr] = useState(false);
  useEffect(() => setF(init()), [r.id, r.lastEditedAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify(f) !== JSON.stringify(init());
  const num = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s) : NaN);

  const save = () => {
    const h = num(f.hoursTarget);
    const e = num(f.errorsTarget);
    if (!f.appName.trim() || !Number.isFinite(h) || !Number.isFinite(e)) {
      setErr(true);
      return;
    }
    saveRequest(r.id, {
      appName: f.appName.trim(),
      dataOwner: f.dataOwner,
      backupOwner: f.backupOwner === NONE ? null : f.backupOwner,
      hoursTarget: h,
      errorsTarget: e,
      plannedLive: f.plannedLive || null,
    });
    setErr(false);
    toast({ title: t.toast.detailsSaved(r.id) });
  };

  const dis = !g.edit.ok;
  const wrap = (node: React.ReactNode) => <GuardTip gate={g.edit}>{node}</GuardTip>;

  return (
    <div className="space-y-4">
      <Panel title={t.req.ownersTitle}>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.fields.appName} className="col-span-2">
            {wrap(<Input value={f.appName} disabled={dis} onChange={(e) => setF({ ...f, appName: e.target.value })} className="h-8 bg-card text-[12.5px]" data-testid="input-app-name" />)}
          </Field>
          <Field label={t.fields.dataOwner}>
            {wrap(
              <Select value={f.dataOwner} disabled={dis} onValueChange={(v) => setF({ ...f, dataOwner: v })}>
                <SelectTrigger className="h-8 w-full bg-card text-[12px]" data-testid="select-data-owner">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STAFF.map((n) => (
                    <SelectItem key={n} value={n}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>,
            )}
          </Field>
          <Field label={t.fields.backupOwner}>
            {wrap(
              <Select value={f.backupOwner} disabled={dis} onValueChange={(v) => setF({ ...f, backupOwner: v })}>
                <SelectTrigger className={cn('h-8 w-full bg-card text-[12px]', f.backupOwner === NONE && 'text-[hsl(4_55%_42%)]')} data-testid="select-request-backup">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>{t.common.notNamed}</SelectItem>
                  {STAFF.filter((n) => n !== f.dataOwner).map((n) => (
                    <SelectItem key={n} value={n}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>,
            )}
          </Field>
        </div>
      </Panel>
      <Panel title={t.req.measuresTitle}>
        <div className="grid grid-cols-2 gap-4">
          {(
            [
              ['hoursTarget', t.req.hoursMeasure, r.hoursBefore, t.common.hPerMonth],
              ['errorsTarget', t.req.errorsMeasure, r.errorsBefore, t.common.perQuarter],
            ] as const
          ).map(([k, label, before, unit]) => (
            <div key={k} className="rounded-md border bg-background/60 p-3">
              <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">{label}</div>
              <div className="mt-2 flex items-end gap-3">
                <div>
                  <div className="text-[11px] text-muted-foreground">{t.req.before}</div>
                  <div className="text-[22px] font-semibold leading-none text-muted-foreground num">{before}</div>
                </div>
                <ArrowRight className="mb-1 h-4 w-4 text-muted-foreground" />
                <div>
                  <div className="text-[11px] text-muted-foreground">{t.req.target}</div>
                  {wrap(
                    <Input type="number" min={0} value={f[k]} disabled={dis} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="h-8 w-20 bg-card text-[14px] font-semibold num" data-testid={`input-${k}`} />,
                  )}
                </div>
                <span className="mb-1.5 text-[11.5px] text-muted-foreground">{unit}</span>
              </div>
            </div>
          ))}
        </div>
        <Field label={t.req.planned} className="mt-3 w-[200px]">
          {wrap(<Input type="date" value={f.plannedLive} disabled={dis} onChange={(e) => setF({ ...f, plannedLive: e.target.value })} className="h-8 bg-card text-[12px]" data-testid="input-planned-live" />)}
        </Field>
        {err && <p className="mt-2 text-[12px] text-destructive">{t.inventory.invalidNumber}</p>}
        <div className="mt-3 flex justify-end gap-2 border-t pt-3">
          {dirty && (
            <Button size="sm" variant="ghost" onClick={() => setF(init())}>
              {t.common.cancel}
            </Button>
          )}
          <GuardedButton gate={g.edit} size="sm" onClick={save} disabled={!dirty} data-testid="button-save-request">
            {t.req.saveDetails}
          </GuardedButton>
        </div>
      </Panel>
    </div>
  );
}

// ---------- Dialogs ----------

function DecisionDialog({ r, mode, onClose }: { r: RebuildRequest; mode: null | 'approve' | 'reject'; onClose: () => void }) {
  const { t, decideRequest } = useApp();
  const { toast } = useToast();
  const [reason, setReason] = useState('');
  const [err, setErr] = useState(false);
  const close = () => {
    setReason('');
    setErr(false);
    onClose();
  };
  return (
    <Dialog open={mode !== null} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-md">
        {mode === 'approve' ? (
          <>
            <DialogHeader>
              <DialogTitle>{t.req.approveTitle(r.id)}</DialogTitle>
              <DialogDescription>{t.req.approveBody}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={close}>
                {t.common.cancel}
              </Button>
              <Button
                data-testid="button-confirm-approve"
                onClick={() => {
                  decideRequest(r.id, 'approved');
                  toast({ title: t.toast.approved(r.id), description: t.req.approvedBanner });
                  close();
                }}
              >
                <BadgeCheck /> {t.req.approve}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{t.req.rejectTitle(r.id)}</DialogTitle>
              <DialogDescription>{t.req.rejectBody}</DialogDescription>
            </DialogHeader>
            <Field label={t.req.reason}>
              <Textarea
                value={reason}
                data-testid="input-reject-reason"
                onChange={(e) => {
                  setReason(e.target.value);
                  setErr(false);
                }}
                placeholder={t.req.rejectHint}
                rows={3}
                className={cn(err && 'border-destructive')}
              />
            </Field>
            {err && <p className="text-[12px] text-destructive">{t.req.rejectReasonRequired}</p>}
            <DialogFooter>
              <Button variant="outline" onClick={close}>
                {t.common.cancel}
              </Button>
              <Button
                variant="destructive"
                data-testid="button-confirm-reject"
                onClick={() => {
                  if (!reason.trim()) {
                    setErr(true);
                    return;
                  }
                  decideRequest(r.id, 'rejected', reason.trim());
                  toast({ title: t.toast.rejected(r.id) });
                  close();
                }}
              >
                {t.req.reject}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function LiveDialog({ r, sheet, open, onClose }: { r: RebuildRequest; sheet: SheetRow; open: boolean; onClose: () => void }) {
  const { t, markLive } = useApp();
  const { toast } = useToast();
  const [date, setDate] = useState(r.plannedLive && r.plannedLive <= TODAY ? r.plannedLive : TODAY);
  const [hours, setHours] = useState(String(r.hoursTarget));
  const [err, setErr] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t.req.liveTitle(r.appName)}</DialogTitle>
          <DialogDescription>{t.req.liveBody}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.req.liveDate}>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-8 text-[12px]" data-testid="input-live-date" />
          </Field>
          <Field label={t.req.hoursAfter}>
            <Input type="number" min={0} value={hours} onChange={(e) => setHours(e.target.value)} className="h-8 text-[12.5px] num" data-testid="input-live-hours" />
          </Field>
        </div>
        <p className="text-[12px] text-muted-foreground num">
          {t.req.hoursMeasure}: {sheet.hours} → {hours || '—'}
        </p>
        {err && <p className="text-[12px] text-destructive">{t.req.liveInvalid}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button
            data-testid="button-confirm-live"
            onClick={() => {
              if (!date || !/^\d+$/.test(hours.trim())) {
                setErr(true);
                return;
              }
              const h = Number(hours);
              markLive(r.id, { liveDate: date, hoursAfter: h });
              toast({ title: t.toast.live(r.appName, sheet.hours - h) });
              onClose();
            }}
          >
            <Rocket /> {t.req.markLive}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

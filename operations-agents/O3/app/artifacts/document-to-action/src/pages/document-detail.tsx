import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearch } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Sparkles, AlertTriangle, RefreshCw, FileSearch, ChevronRight, Loader2 } from 'lucide-react';
import { useExtractObligations } from '@workspace/api-client-react';
import type { ExtractionResult, ProposedObligation } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useT } from '@/i18n/translations';
import { useWorkspace, type AiProposal } from '@/store/workspace';
import { PEOPLE, TODAY, type Obligation } from '@/data/seed';
import { defaultReminder } from '@/lib/obligations';
import { ApprovalDisplay, EmptyState, ExtractBadge, PermButton, PersonChip, RiskBadge, ScheduleCell, usePageTitle } from '@/components/common';
import NotFound from '@/pages/not-found';
import { cn } from '@/lib/utils';

export default function DocumentDetailPage() {
  usePageTitle('title.document');
  const params = useParams<{ id: string }>();
  const search = useSearch();
  const ws = useWorkspace();
  const { t, date, dateTime } = useT();
  const { toast } = useToast();
  const contract = ws.contracts.find((c) => c.id === params.id);
  const initialClause = new URLSearchParams(search).get('clause');
  const [selectedClause, setSelectedClause] = useState<string | null>(initialClause);
  const [selectedOb, setSelectedOb] = useState<string | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const clauseRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const extract = useExtractObligations();
  const [lastModel, setLastModel] = useState<string | null>(null);

  useEffect(() => {
    if (initialClause) setSelectedClause(initialClause);
  }, [initialClause]);

  useEffect(() => {
    if (selectedClause) clauseRefs.current[selectedClause]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [selectedClause, flashKey]);

  if (!contract) return <NotFound />;
  const obs = ws.obligations.filter((o) => o.contractId === contract.id).sort((a, b) => a.clauseRef.localeCompare(b.clauseRef, undefined, { numeric: true }));

  const selectOb = (o: Obligation) => {
    setSelectedOb(o.id);
    setSelectedClause(o.clauseRef);
    setFlashKey((k) => k + 1);
  };

  const runExtraction = () => {
    extract.mutate(
      {
        data: {
          documentTitle: contract.title,
          counterparty: contract.counterparty,
          language: ws.lang,
          referenceDate: TODAY,
          clauses: contract.clauses.map((c) => ({ ref: c.ref, heading: c.heading, text: c.text })),
          owners: PEOPLE.filter((p) => p.role !== 'auditor').map((p) => ({ name: p.name, title: p.title })),
        },
      },
      {
        onSuccess: (result: ExtractionResult) => {
          const valid = new Set(contract.clauses.map((c) => c.ref));
          const proposals: AiProposal[] = result.obligations
            .filter((p: ProposedObligation) => valid.has(p.clauseRef))
            .map((p: ProposedObligation) => {
              const owner = PEOPLE.find((x) => x.name.toLowerCase() === p.owner.toLowerCase()) ?? PEOPLE.find((x) => p.owner.toLowerCase().includes(x.name.split(' ')[1].toLowerCase()));
              const isOneOff = p.scheduleType === 'one_off';
              const dueDate = isOneOff ? p.dueDate : null;
              const nextOccurrence = p.scheduleType === 'recurring' ? p.dueDate : null;
              const anchor = dueDate ?? nextOccurrence;
              return {
                clauseRef: p.clauseRef,
                title: p.title,
                task: p.task,
                ownerId: owner?.id ?? contract.ownerId,
                scheduleType: p.scheduleType,
                dueDate,
                nextOccurrence,
                recurrence: isOneOff ? null : p.recurrence,
                // New proposals never start with a reminder already in the past.
                reminderDate: p.scheduleType === 'continuous' ? null : (() => {
                  const r = defaultReminder(anchor);
                  return r && anchor && r < TODAY && anchor >= TODAY ? TODAY : r;
                })(),
                penalty: p.penalty,
                risk: p.risk,
                riskReason: p.riskReason,
              };
            });
          setLastModel(result.model);
          if (proposals.length === 0) {
            toast({ title: t('reader.extractEmpty') });
            return;
          }
          ws.addAiDrafts(contract.id, proposals, result.model);
          toast({ title: t('reader.extractDone', { n: proposals.length }), description: t('reader.extractDoneBody') });
        },
      },
    );
  };

  const errMsg = extract.error ? ((extract.error as unknown as { data?: { error?: string } }).data?.error ?? (extract.error as Error).message ?? t('common.unknownError')) : null;
  const selected = obs.find((o) => o.id === selectedOb);

  return (
    <div className="flex h-[calc(100dvh-3.5rem-3rem)] flex-col">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link href="/documents" className="mb-2 inline-flex items-center gap-1 text-[12px] font-medium text-muted-foreground hover:text-primary" data-testid="link-back-documents">
            <ArrowLeft className="h-3.5 w-3.5" />
            {t('reader.back')}
          </Link>
          <h1 className="max-w-[820px] text-[20px] font-semibold tracking-[-0.02em]" data-testid="text-document-title">{contract.title}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
            <span className="font-mono text-[11.5px]">{contract.file}</span>
            <span>{t('field.counterparty')}: <span className="text-foreground">{contract.counterparty}</span></span>
            <span className="num">{t('field.term')}: <span className="text-foreground">{date(contract.keyTerms.termStart)} – {date(contract.keyTerms.termEnd)}</span></span>
            <span className="flex items-center gap-1.5">{t('field.documentOwner')}: <PersonChip id={contract.ownerId} /></span>
            <ExtractBadge status={contract.extractionStatus} />
          </div>
        </div>
        <PermButton action="extract" onClick={runExtraction} disabled={extract.isPending} className="min-w-[200px]" data-testid="button-extract">
          {extract.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-accent" />}
          {extract.isPending ? t('reader.extracting', { n: contract.clauses.length }) : t('reader.extract')}
        </PermButton>
      </div>

      <AnimatePresence>
        {errMsg && !extract.isPending && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-3 flex items-center justify-between gap-3 rounded-lg border border-[hsl(var(--danger)/0.3)] bg-[hsl(var(--danger-soft))] px-4 py-3" data-testid="error-extraction">
            <div className="flex items-start gap-2.5 text-[13px]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--danger))]" />
              <div>
                <div className="font-semibold text-[hsl(var(--danger))]">{t('reader.extractFailed')}</div>
                <div className="text-foreground/80">{errMsg}</div>
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={runExtraction} data-testid="button-retry-extraction">
              <RefreshCw className="h-3.5 w-3.5" />
              {t('common.retry')}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* Clauses */}
        <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border bg-card shadow-sm" data-testid="panel-clauses">
          <div className="flex items-center justify-between border-b px-5 py-3">
            <h2 className="text-[13px] font-semibold">{t('reader.clauses')}</h2>
            <span className="text-[11.5px] text-muted-foreground num">{contract.clauses.length}</span>
          </div>
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3 scrollbar-thin">
            {contract.clauses.map((c) => {
              const linked = obs.filter((o) => o.clauseRef === c.ref).length;
              const active = selectedClause === c.ref;
              return (
                <div
                  key={`${c.ref}-${active ? flashKey : 0}`}
                  ref={(el) => { clauseRefs.current[c.ref] = el; }}
                  onClick={() => { setSelectedClause(c.ref); setSelectedOb(null); }}
                  className={cn(
                    'group cursor-pointer rounded-lg border-l-[3px] px-4 py-3 transition-colors',
                    active ? 'clause-flash border-accent bg-accent/15' : 'border-transparent hover:bg-muted/60',
                  )}
                  data-testid={`clause-${c.ref}`}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-serif text-[14.5px] leading-relaxed">
                      <span className="mr-1.5 font-sans text-[13px] font-semibold text-primary">{c.ref} {c.heading}:</span>
                      {c.text}
                    </p>
                    {linked > 0 && <span className="shrink-0 rounded-full bg-secondary px-1.5 py-0.5 text-[10.5px] font-semibold text-primary">{t('reader.linked', { n: linked })}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Obligations */}
        <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border bg-card shadow-sm" data-testid="panel-obligations">
          <div className="flex items-center justify-between border-b px-5 py-3">
            <h2 className="text-[13px] font-semibold">{t('reader.obligations')}</h2>
            <span className="text-[11.5px] text-muted-foreground num">{obs.length}</span>
          </div>
          {obs.some((o) => o.needsReview) && (
            <div className="flex items-center gap-2 border-b bg-accent/15 px-5 py-2 text-[11.5px]">
              <Sparkles className="h-3.5 w-3.5 text-accent-foreground" />
              {t('reader.aiNotice')}
              {lastModel && <span className="ml-auto font-mono text-[10.5px] text-muted-foreground">{t('reader.model', { model: lastModel })}</span>}
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto p-3 scrollbar-thin">
            {extract.isPending && (
              <div className="mb-3 space-y-2 rounded-lg border border-dashed border-accent p-4" data-testid="state-extracting">
                <div className="flex items-center gap-2 text-[13px] font-medium">
                  <Sparkles className="h-4 w-4 animate-pulse text-accent-foreground" />
                  {t('reader.extracting', { n: contract.clauses.length })}
                </div>
                <p className="text-[12px] text-muted-foreground">{t('reader.extractingSub')}</p>
                {[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
              </div>
            )}
            {obs.length === 0 && !extract.isPending ? (
              <EmptyState icon={FileSearch} title={t('reader.noObligations')} sub={t('reader.noObligationsSub')} />
            ) : (
              <>
                {!selected && obs.length > 0 && <p className="px-2 pb-2 text-[11.5px] text-muted-foreground">{t('reader.selectHint')}</p>}
                <ul className="space-y-1.5">
                  {obs.map((o, i) => (
                    <motion.li key={o.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.03 }}>
                      <div
                        onClick={() => selectOb(o)}
                        className={cn(
                          'group cursor-pointer rounded-lg border p-3 transition-all',
                          selectedOb === o.id ? 'border-primary bg-secondary/60 shadow-sm' : selectedClause === o.clauseRef ? 'border-accent/70 bg-accent/5' : 'border-border hover:border-primary/30 hover:bg-muted/40',
                        )}
                        data-testid={`obligation-card-${o.id}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-primary-foreground">{o.clauseRef}</span>
                            <span className="truncate text-[13px] font-semibold">{o.title}</span>
                          </div>
                          <ApprovalDisplay o={o} />
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-[12.5px] text-muted-foreground">{o.task}</p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                          <div className="flex flex-wrap items-center gap-3">
                            <PersonChip id={o.ownerId} />
                            <ScheduleCell o={o} compact />
                            <RiskBadge risk={o.risk} />
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-[12px] text-primary"
                            onClick={(e) => { e.stopPropagation(); ws.openObligation(o.id, o.needsReview ? 'obligation' : 'source'); }}
                            data-testid={`button-open-${o.id}`}
                          >
                            {t('common.open')}
                            <ChevronRight className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </motion.li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <div className="border-t px-5 py-2 text-[11px] text-muted-foreground">
            {t('field.uploaded')}: {dateTime(contract.uploadedAt)}
          </div>
        </section>
      </div>
    </div>
  );
}

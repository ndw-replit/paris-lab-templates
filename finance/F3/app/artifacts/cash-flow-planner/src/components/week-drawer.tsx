import { useState } from 'react';
import { Copy, FileSpreadsheet, FileText, Mail, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Gate, Pill, WeekSelect, report } from '@/components/shared';
import { EVIDENCE } from '@/data/seed';
import { canCreateScenario, canEditScenario } from '@/domain/permissions';
import { formatDate, formatDateTime, formatEurK, formatEurM, formatSignedEurK } from '@/domain/format';
import { useT } from '@/i18n';
import { cn } from '@/lib/utils';
import { addPayrollAdjustment, clearMovementOverride, createScenario, removePayrollAdjustment, setMovementOverride, useCurrentUser } from '@/state/workspace';
import type { Check, EvidenceDoc, Scenario, ScenarioMovement, WeekResult } from '@/domain/types';

const fmtAmt = (k: number, lang: 'en' | 'fr') => formatEurK(k, lang, Number.isInteger(k) ? 0 : 1);

function MovementRow({ m, scenario, check }: { m: ScenarioMovement; scenario: Scenario; check: Check }) {
  const { t, lang } = useT();
  const [amount, setAmount] = useState(String(m.amount));
  const [week, setWeek] = useState(m.week);
  const isSource = m.origin === 'source';
  const disabled = !check.allowed;
  const canMove = isSource && m.type === 'receipt' && m.category === 'customer';
  const amountChanged = Number(amount) !== m.amount && amount.trim() !== '' && !Number.isNaN(Number(amount));
  return (
    <li className="rise rounded-md border border-border bg-card px-3 py-2.5" data-testid={`row-movement-${m.id}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-[13px] font-medium text-primary">{m.counterparty ?? t(`category.${m.category}`)}</span>
            {m.status === 'delayed' && <Pill tone="bad">{t('movementStatus.delayed')}</Pill>}
            {!isSource && <Pill tone="navy">{t('movements.generated')}</Pill>}
            {isSource && m.modified && <Pill tone="warn">{t('movements.modified')}</Pill>}
          </div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">
            {m.counterparty ? t(`category.${m.category}`) + ' · ' : ''}{m.reference}{m.site ? ` · ${m.site}` : ''}
            {isSource && ` · ${t(`movementStatus.${m.status}`)}`}
            {m.contractualWeek && ` · ${t('movements.contractWeek', { week: m.contractualWeek })}`}
          </div>
        </div>
        <div className="num shrink-0 text-right text-[13px] font-semibold text-primary">{fmtAmt(m.amount, lang)}</div>
      </div>
      {isSource && (
        <>
          <div className="mt-2 grid grid-cols-2 gap-2 rounded bg-secondary/60 px-2.5 py-1.5 text-[11.5px]">
            <div><span className="text-muted-foreground">{t('movements.sourceValue')}: </span><span className="num font-medium">{fmtAmt(m.sourceAmount ?? 0, lang)} · {t('common.wk', { week: m.sourceWeek ?? 0 })}</span></div>
            <div><span className="text-muted-foreground">{t('movements.scenarioValue')}: </span><span className={cn('num font-medium', m.modified && 'text-[hsl(36_70%_30%)]')}>{fmtAmt(m.amount, lang)} · {t('common.wk', { week: m.week })}</span></div>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Gate check={check}>
              <Input type="number" min={0} step={1} value={amount} disabled={disabled} onChange={(e) => setAmount(e.target.value)} className="num h-8 w-24 bg-card text-[12.5px]" aria-label={t('common.amountK')} data-testid={`input-amount-${m.id}`} />
            </Gate>
            <Gate check={check}>
              <Button size="sm" variant="secondary" disabled={disabled || !amountChanged} onClick={() => report(setMovementOverride(scenario.id, m.id, { amount: Number(amount) }), 'movements.amountUpdated')} data-testid={`button-apply-amount-${m.id}`}>{t('movements.apply')}</Button>
            </Gate>
            {canMove && (
              <>
                <span className="ml-1 text-[11.5px] text-muted-foreground">{t('movements.moveTo')}</span>
                <Gate check={check}>
                  <div className="w-[118px]"><WeekSelect value={week} onChange={setWeek} disabled={disabled} testId={`select-week-${m.id}`} /></div>
                </Gate>
                <Gate check={check}>
                  <Button size="sm" variant="secondary" disabled={disabled || week === m.week} onClick={() => report(setMovementOverride(scenario.id, m.id, { week }), 'movements.weekMoved', { week })} data-testid={`button-move-${m.id}`}>{t('movements.apply')}</Button>
                </Gate>
              </>
            )}
            <Gate check={check} className="ml-auto">
              <Button size="sm" variant="ghost" disabled={disabled || !m.modified} onClick={() => { report(clearMovementOverride(scenario.id, m.id), 'movements.reverted'); setAmount(String(m.sourceAmount)); setWeek(m.sourceWeek ?? m.week); }} data-testid={`button-revert-${m.id}`}>
                <RotateCcw className="h-3.5 w-3.5" />{t('movements.revert')}
              </Button>
            </Gate>
          </div>
        </>
      )}
    </li>
  );
}

function EvidenceCard({ doc }: { doc: EvidenceDoc }) {
  const { t, lang } = useT();
  const Icon = doc.kind === 'csv' ? FileSpreadsheet : doc.kind === 'email' ? Mail : FileText;
  return (
    <div className="rise rounded-md border border-border bg-card" data-testid={`card-evidence-${doc.id}`}>
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <Icon className="h-3.5 w-3.5 text-primary/70" />
        <span className="flex-1 truncate text-[12.5px] font-medium text-primary">{doc.title}</span>
        <Pill>{doc.source === 'm365' ? 'Microsoft 365' : doc.source === 'gmail' ? 'Gmail' : 'Xero'}</Pill>
      </div>
      <div className="px-3 py-2 text-[12px]">
        {doc.kind === 'email' && (
          <dl className="mb-2 grid grid-cols-[64px_1fr] gap-y-0.5 text-[11.5px]">
            <dt className="text-muted-foreground">{t('movements.subject')}</dt><dd>{doc.from}</dd>
            <dt className="text-muted-foreground">{t('movements.recipient')}</dt><dd>{doc.to}</dd>
            <dt className="text-muted-foreground">{t('movements.emailSubject')}</dt><dd className="font-medium">{doc.subject}</dd>
            <dt className="text-muted-foreground">{t('audit.timestamp')}</dt><dd>{formatDateTime(doc.date, lang)}</dd>
          </dl>
        )}
        {doc.kind === 'csv' ? (
          <CsvTable body={doc.body} />
        ) : (
          <p className="whitespace-pre-wrap leading-relaxed text-foreground/85">{doc.body}</p>
        )}
        {doc.kind !== 'email' && <div className="mt-1.5 text-[11px] text-muted-foreground">{formatDate(doc.date, lang)}</div>}
      </div>
    </div>
  );
}

function CsvTable({ body }: { body: string }) {
  const [head, ...rows] = body.split('\n').map((l) => l.split(','));
  return (
    <div className="max-h-[260px] overflow-auto rounded border border-border">
      <table className="num w-full text-[11px]">
        <thead className="sticky top-0 bg-secondary"><tr>{head.map((h) => <th key={h} className="px-2 py-1 text-left font-semibold text-primary">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-border/60">{r.map((c, j) => <td key={j} className="px-2 py-0.5">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function WeekDrawer({ week, scenario, onClose }: { week: WeekResult | null; scenario: Scenario; onClose: () => void }) {
  const { t, lang, scenarioName } = useT();
  const user = useCurrentUser();
  const [payAmt, setPayAmt] = useState('');
  const [payNote, setPayNote] = useState('');
  const isPreset = scenario.kind !== 'saved';
  const forecastCheck = canEditScenario(user, scenario, 'forecast');
  const supplierCheck = canEditScenario(user, scenario, 'supplier');
  const copyCheck = canCreateScenario(user);
  const checkFor = (m: ScenarioMovement) => (m.category === 'supplierRun' ? supplierCheck : forecastCheck);

  if (!week) return <Sheet open={false} />;
  const receipts = week.movements.filter((m) => m.type === 'receipt');
  const payments = week.movements.filter((m) => m.type === 'payment');
  const evidence = EVIDENCE.filter((e) => e.weeks.includes(week.week));
  const adjustments = scenario.drivers.payrollAdjustments.filter((p) => p.week === week.week);
  const sum = (l: ScenarioMovement[]) => l.reduce((s, m) => s + m.amount, 0);

  const createCopy = () => {
    report(createScenario({ name: t('movements.copyName', { name: scenarioName(scenario) }), drivers: scenario.drivers, basedOn: scenario.id }), 'movements.copyCreated');
  };

  return (
    <Sheet open={!!week} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-hidden bg-background p-0 sm:max-w-[560px]" data-testid="drawer-week">
        <SheetHeader className="border-b border-border bg-card px-5 py-4 text-left">
          <SheetTitle className="flex items-center gap-2 text-primary">
            {t('movements.drawerTitle', { week: week.week })}
            <Pill tone={week.belowFloor ? 'bad' : 'good'}>{week.belowFloor ? t('overview.breach') : t('overview.clear')}</Pill>
          </SheetTitle>
          <SheetDescription className="text-[12px]">{formatDate(week.weekStart, lang)} · {scenarioName(scenario)}</SheetDescription>
          <div className="num mt-2 grid grid-cols-4 gap-2 text-[11.5px]">
            {[['week.opening', formatEurM(week.opening, lang)], ['week.receipts', formatEurK(week.receipts, lang)], ['week.payments', formatEurK(week.payments, lang)], ['week.closing', formatEurM(week.closing, lang)]].map(([k, v]) => (
              <div key={k}><div className="label-caps">{t(k)}</div><div className="font-semibold text-primary">{v}</div></div>
            ))}
          </div>
          <div className={cn('num text-[12px] font-semibold', week.headroom < 0 ? 'text-destructive' : 'text-[hsl(var(--positive))]')}>{t('week.headroom')} {formatSignedEurK(week.headroom, lang)}</div>
        </SheetHeader>

        {isPreset && (
          <div className="flex items-center gap-3 border-b border-accent/50 bg-accent/15 px-5 py-2.5 text-[12px] text-primary">
            <span className="flex-1">{t('movements.presetBanner')}</span>
            <Gate check={copyCheck}>
              <Button size="sm" disabled={!copyCheck.allowed} onClick={createCopy} data-testid="button-create-copy"><Copy className="h-3.5 w-3.5" />{t('movements.createCopy')}</Button>
            </Gate>
          </div>
        )}

        <Tabs defaultValue="receipts" className="flex min-h-0 flex-1 flex-col">
          <TabsList className="mx-5 mt-3 grid w-auto grid-cols-3">
            <TabsTrigger value="receipts" data-testid="tab-receipts">{t('movements.tabReceipts')} · {receipts.length}</TabsTrigger>
            <TabsTrigger value="payments" data-testid="tab-payments">{t('movements.tabPayments')} · {payments.length}</TabsTrigger>
            <TabsTrigger value="evidence" data-testid="tab-evidence">{t('movements.tabEvidence')} · {evidence.length}</TabsTrigger>
          </TabsList>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-3">
            <p className="mb-2 text-[11px] text-muted-foreground">{t('movements.sourceLocked')}</p>
            <TabsContent value="receipts" className="mt-0 space-y-2">
              {receipts.length === 0 ? <div className="py-8 text-center text-[12px] text-muted-foreground">{t('movements.noLines')}</div> : (
                <ul className="space-y-2">{receipts.map((m) => <MovementRow key={`${scenario.id}-${m.id}-${m.amount}-${m.week}`} m={m} scenario={scenario} check={checkFor(m)} />)}</ul>
              )}
              <div className="num flex justify-between border-t border-border pt-2 text-[12px] font-semibold text-primary"><span>{t('movements.total')}</span><span>{formatEurK(sum(receipts), lang)}</span></div>
            </TabsContent>
            <TabsContent value="payments" className="mt-0 space-y-3">
              <ul className="space-y-2">{payments.map((m) => <MovementRow key={`${scenario.id}-${m.id}-${m.amount}-${m.week}`} m={m} scenario={scenario} check={checkFor(m)} />)}</ul>
              <div className="num flex justify-between border-t border-border pt-2 text-[12px] font-semibold text-primary"><span>{t('movements.total')}</span><span>{formatEurK(sum(payments), lang, 1)}</span></div>
              <div className="rounded-md border border-dashed border-primary/25 bg-card px-3 py-3">
                <div className="label-caps mb-2">{t('movements.payrollTitle')}</div>
                {adjustments.length === 0 ? <div className="mb-2 text-[12px] text-muted-foreground">{t('movements.payrollNone')}</div> : (
                  <ul className="mb-2 space-y-1">
                    {adjustments.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-2 text-[12.5px]" data-testid={`row-payroll-${p.id}`}>
                        <span className="num font-medium">{formatSignedEurK(p.amount, lang)}{p.note ? <span className="ml-2 font-normal text-muted-foreground">{p.note}</span> : null}</span>
                        <Gate check={forecastCheck}>
                          <Button size="sm" variant="ghost" disabled={!forecastCheck.allowed} onClick={() => report(removePayrollAdjustment(scenario.id, p.id), 'movements.payrollRemoved')} data-testid={`button-remove-payroll-${p.id}`}><Trash2 className="h-3.5 w-3.5" /></Button>
                        </Gate>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="flex flex-wrap items-center gap-1.5">
                  <Gate check={forecastCheck}><Input type="number" step={1} value={payAmt} onChange={(e) => setPayAmt(e.target.value)} disabled={!forecastCheck.allowed} className="num h-8 w-24 bg-card text-[12.5px]" aria-label={t('common.amountK')} data-testid="input-payroll-amount" /></Gate>
                  <Gate check={forecastCheck}><Input value={payNote} onChange={(e) => setPayNote(e.target.value)} disabled={!forecastCheck.allowed} className="h-8 w-40 bg-card text-[12.5px]" aria-label={t('common.note')} data-testid="input-payroll-note" /></Gate>
                  <Gate check={forecastCheck}>
                    <Button size="sm" variant="secondary" disabled={!forecastCheck.allowed || !payAmt || Number.isNaN(Number(payAmt)) || Number(payAmt) === 0}
                      onClick={() => { if (report(addPayrollAdjustment(scenario.id, week.week, Number(payAmt), payNote.trim() || undefined), 'movements.payrollAdded')) { setPayAmt(''); setPayNote(''); } }} data-testid="button-add-payroll">
                      <Plus className="h-3.5 w-3.5" />{t('movements.payrollAdd')}
                    </Button>
                  </Gate>
                </div>
                <div className="mt-1 text-[10.5px] text-muted-foreground">{t('common.amountK')} · {t('common.note')} ({t('common.optional')})</div>
              </div>
            </TabsContent>
            <TabsContent value="evidence" className="mt-0 space-y-2">
              {evidence.length === 0 ? <div className="py-8 text-center text-[12px] text-muted-foreground">{t('movements.evidenceNone')}</div> : evidence.map((d) => <EvidenceCard key={d.id} doc={d} />)}
            </TabsContent>
          </div>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearch } from 'wouter';
import { AlertOctagon, Download, FileQuestion, FileWarning, Headset, MessageSquareWarning, Search, SearchX, Send, Truck, UserRound } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { brand } from '@/config/brand';
import { buildPdf, downloadBlob } from '@/lib/files';
import { fmt, useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import type { HandoffReason, Invoice } from '@/store/types';
import { EmptyState, GatedButton, KV, PageHeader, Panel, Ref, StatusBadge, useDeny } from '@/components/common';
import { HandoffDialog, type HandoffPrefill } from '@/components/handoff-dialog';
import { VisitRequestTab } from '@/components/desk/visit-request';

type Tab = 'technician' | 'visit' | 'invoice';

export default function CustomerDesk() {
  const { t, window: win, date, dateTime } = useI18n();
  const { state, logDownload } = useStore();
  const deny = useDeny();
  const { toast } = useToast();
  const search = useSearch();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string>('BK-2601');
  const [tab, setTab] = useState<Tab>('technician');
  const [editRef, setEditRef] = useState<string | null>(null);
  const [prefill, setPrefill] = useState<HandoffPrefill | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const handoffsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const p = new URLSearchParams(search);
    const ref = p.get('ref');
    const tb = p.get('tab') as Tab | null;
    const vcr = p.get('vcr');
    const ho = p.get('handoff');
    if (ref) {
      setSelected(ref);
      setQuery('');
    }
    if (tb) setTab(tb);
    if (vcr) setEditRef(vcr);
    if (ho) {
      setFlash(ho);
      setTimeout(() => handoffsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
      setTimeout(() => setFlash(null), 2400);
    }
  }, [search]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return state.bookings;
    return state.bookings.filter((b) =>
      [b.ref, b.invoiceRef, b.customer, b.technician].some((v) => v.toLowerCase().includes(q)),
    );
  }, [query, state.bookings]);

  useEffect(() => {
    if (results.length && !results.some((r) => r.ref === selected)) setSelected(results[0].ref);
  }, [results, selected]);

  const booking = state.bookings.find((b) => b.ref === selected) ?? null;
  const invoiceRows = state.invoices.filter((i) => results.some((r) => r.ref === i.bookingRef));
  const handoffDeny = deny('send_handoffs');
  const downloadDeny = deny('download_invoices');

  const download = (inv: Invoice) => {
    const filename = `${inv.ref}-copy.pdf`;
    const blob = buildPdf(
      [
        { text: brand.companyName, size: 18, y: 780, bold: true },
        { text: 'Invoice copy', size: 11, y: 762 },
        { text: 'Invoice reference', size: 9, y: 712 },
        { text: inv.ref, size: 14, y: 696, bold: true },
        { text: 'Booking reference', size: 9, y: 662 },
        { text: inv.bookingRef, size: 14, y: 646, bold: true },
        { text: 'Customer', size: 9, y: 612 },
        { text: inv.customer, size: 14, y: 596, bold: true },
        { text: 'Issue date', size: 9, y: 562 },
        { text: inv.issueDate, size: 14, y: 546, bold: true },
        { text: `Copy issued from the ${brand.productName}. ${brand.emailDomain}`, size: 8, y: 80 },
      ],
      [748, 96],
    );
    if (logDownload(inv.ref, filename)) {
      downloadBlob(blob, filename);
      toast({ title: fmt(t.desk.downloaded, { ref: inv.ref }), description: filename });
    }
  };

  const openHandoff = (reason: HandoffReason, reference: string) => setPrefill({ reason, reference });

  return (
    <div className="space-y-5">
      <PageHeader title={t.desk.title} subtitle={t.desk.subtitle} />

      <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Panel title={t.desk.lookup} className="rise rise-1 self-start" bodyClassName="p-0">
          <div className="p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.desk.lookupHint} className="h-9 bg-background pl-8" data-testid="input-lookup" />
            </div>
          </div>
          <div className="border-t border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            {t.desk.records} · {fmt(t.common.results, { count: results.length })}
          </div>
          {results.length === 0 ? (
            <EmptyState compact icon={SearchX} title={t.desk.noRecordsTitle} body={t.desk.noRecordsBody} />
          ) : (
            <ul className="max-h-[440px] overflow-y-auto pb-1.5">
              {results.map((b) => (
                <li key={b.ref}>
                  <button
                    type="button"
                    onClick={() => setSelected(b.ref)}
                    data-testid={`record-${b.ref}`}
                    className={cn(
                      'relative flex w-full flex-col gap-0.5 px-3 py-2.5 text-left transition-colors',
                      selected === b.ref ? 'bg-secondary' : 'hover:bg-secondary/50',
                    )}
                  >
                    {selected === b.ref && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-primary" />}
                    <div className="flex items-center justify-between gap-2">
                      <span className="ref-chip font-medium text-primary">{b.ref}</span>
                      <StatusBadge tone={b.status}>{t.bookingStatus[b.status]}</StatusBadge>
                    </div>
                    <span className="truncate text-[13px] font-medium text-foreground">{b.customer}</span>
                    <span className="truncate text-[11px] text-muted-foreground">{b.technician} · {b.invoiceRef}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="min-w-0 space-y-4">
          {booking ? (
            <Panel className="rise rise-2" bodyClassName="p-0">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Ref>{booking.ref}</Ref>
                    <StatusBadge tone={booking.status}>{t.bookingStatus[booking.status]}</StatusBadge>
                  </div>
                  <h2 className="mt-1.5 text-lg font-semibold text-foreground" data-testid="text-booking-customer">{booking.customer}</h2>
                  <p className="text-xs text-muted-foreground">{booking.technician} · {win(booking.window)}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <GatedButton size="sm" variant="outline" reason={handoffDeny} onClick={() => openHandoff('new_fault', booking.ref)} data-testid="button-handoff-fault">
                    <AlertOctagon className="mr-1.5 h-3.5 w-3.5" />{t.reasons.new_fault}
                  </GatedButton>
                  <GatedButton size="sm" variant="outline" reason={handoffDeny} onClick={() => openHandoff('contract_question', booking.ref)} data-testid="button-handoff-contract">
                    <FileQuestion className="mr-1.5 h-3.5 w-3.5" />{t.reasons.contract_question}
                  </GatedButton>
                  <GatedButton size="sm" variant="outline" reason={handoffDeny} onClick={() => openHandoff('complaint', booking.ref)} data-testid="button-handoff-complaint">
                    <MessageSquareWarning className="mr-1.5 h-3.5 w-3.5" />{t.reasons.complaint}
                  </GatedButton>
                </div>
              </div>
              <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="px-5 pb-5 pt-3">
                <TabsList className="mb-4">
                  <TabsTrigger value="technician" data-testid="tab-technician">{t.desk.tabTechnician}</TabsTrigger>
                  <TabsTrigger value="visit" data-testid="tab-visit">{t.desk.tabVisit}</TabsTrigger>
                  <TabsTrigger value="invoice" data-testid="tab-invoice">{t.desk.tabInvoice}</TabsTrigger>
                </TabsList>

                <TabsContent value="technician" className="mt-0">
                  <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_200px]">
                    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-lg border border-border p-4">
                      <KV label={t.common.technician}><span className="font-medium" data-testid="text-technician">{booking.technician}</span></KV>
                      <KV label={t.common.visitWindow}><span className="tabular whitespace-normal">{win(booking.window)}</span></KV>
                      <KV label={t.common.status}><StatusBadge tone={booking.status}>{t.bookingStatus[booking.status]}</StatusBadge></KV>
                      <KV label={t.common.customer}>{booking.customer}</KV>
                    </dl>
                    <StatusTrack status={booking.status} />
                  </div>
                </TabsContent>

                <TabsContent value="visit" className="mt-0">
                  <VisitRequestTab booking={booking} editRef={editRef} onEditRef={setEditRef} />
                </TabsContent>

                <TabsContent value="invoice" className="mt-0">
                  <div className="overflow-hidden rounded-lg border border-border">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/40 text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                          <th className="px-3 py-2">{t.desk.invoiceRef}</th>
                          <th className="px-3 py-2">{t.common.customer}</th>
                          <th className="px-3 py-2">{t.desk.issued}</th>
                          <th className="px-3 py-2">{t.desk.copy}</th>
                          <th className="px-3 py-2 text-right" />
                        </tr>
                      </thead>
                      <tbody>
                        {invoiceRows.map((inv) => (
                          <tr key={inv.ref} className={cn('border-b border-border/60 last:border-0 transition-colors hover:bg-secondary/40', inv.bookingRef === booking.ref && 'bg-accent/10')} data-testid={`row-invoice-${inv.ref}`}>
                            <td className="px-3 py-2.5"><Ref>{inv.ref}</Ref></td>
                            <td className="px-3 py-2.5">
                              <div>{inv.customer}</div>
                              <div className="text-[11px] text-muted-foreground">{inv.bookingRef}</div>
                            </td>
                            <td className="px-3 py-2.5 tabular text-muted-foreground">{date(inv.issueDate)}</td>
                            <td className="px-3 py-2.5">
                              {inv.copyAvailable ? <StatusBadge tone="connected">{t.desk.available}</StatusBadge> : <StatusBadge tone="warning">{t.desk.notAvailable}</StatusBadge>}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex justify-end gap-1.5">
                                <GatedButton size="sm" variant="ghost" reason={handoffDeny} onClick={() => openHandoff('invoice_dispute', inv.ref)} data-testid={`button-dispute-${inv.ref}`}>
                                  <FileWarning className="mr-1.5 h-3.5 w-3.5" />{t.desk.dispute}
                                </GatedButton>
                                <GatedButton size="sm" reason={downloadDeny ?? (!inv.copyAvailable ? t.denied.noCopy : null)} onClick={() => download(inv)} data-testid={`button-download-${inv.ref}`}>
                                  <Download className="mr-1.5 h-3.5 w-3.5" />{t.desk.download}
                                </GatedButton>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </TabsContent>
              </Tabs>
            </Panel>
          ) : (
            <Panel><EmptyState icon={UserRound} title={t.desk.selectRecord} /></Panel>
          )}

          <div ref={handoffsRef}>
            <Panel title={t.desk.handoffs} hint={t.desk.handoffsHint} className="rise rise-3" bodyClassName="p-0"
              actions={
                <GatedButton size="sm" variant="outline" reason={handoffDeny} onClick={() => openHandoff('new_fault', booking?.ref ?? '')} data-testid="button-new-handoff">
                  <Send className="mr-1.5 h-3.5 w-3.5" />{t.desk.newHandoff}
                </GatedButton>
              }
            >
              {state.handoffs.length === 0 ? (
                <EmptyState compact icon={Headset} title={t.desk.noHandoffsTitle} body={t.desk.noHandoffsBody} />
              ) : (
                <ul className="divide-y divide-border">
                  {state.handoffs.map((h) => (
                    <li key={h.ref} data-testid={`row-handoff-${h.ref}`} className={cn('flex items-start gap-3 px-4 py-3 transition-colors duration-700', flash === h.ref && 'bg-accent/30')}>
                      <Ref>{h.ref}</Ref>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-medium">{t.reasons[h.reason]}</span>
                          <span className="ref-chip text-muted-foreground">{h.reference}</span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">{h.message}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <StatusBadge tone="sent">{t.handoffStatus.sent}</StatusBadge>
                        <div className="mt-1 text-[11px] tabular text-muted-foreground">{h.createdBy} · {dateTime(h.createdAt)}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      </div>

      <HandoffDialog
        prefill={prefill}
        onClose={() => setPrefill(null)}
        onSent={(ref) => {
          setPrefill(null);
          setFlash(ref);
          setTimeout(() => setFlash(null), 2400);
        }}
      />
    </div>
  );
}

function StatusTrack({ status }: { status: 'scheduled' | 'en_route' | 'on_site' | 'completed' }) {
  const { t } = useI18n();
  const steps = ['scheduled', 'en_route', 'on_site', 'completed'] as const;
  const idx = steps.indexOf(status);
  return (
    <ol className="space-y-0 rounded-lg border border-border p-4">
      {steps.map((s, i) => (
        <li key={s} className="relative flex items-center gap-3 pb-3 last:pb-0">
          {i < steps.length - 1 && <span className={cn('absolute left-[9px] top-5 h-[calc(100%-12px)] w-px', i < idx ? 'bg-primary' : 'bg-border')} />}
          <span className={cn('relative z-10 flex h-[19px] w-[19px] items-center justify-center rounded-full border-2', i < idx ? 'border-primary bg-primary' : i === idx ? 'border-accent bg-accent' : 'border-border bg-card')}>
            {i === idx && <Truck className="h-2.5 w-2.5 text-accent-foreground" />}
          </span>
          <span className={cn('text-[13px]', i === idx ? 'font-semibold text-foreground' : i < idx ? 'text-foreground' : 'text-muted-foreground')}>{t.bookingStatus[s]}</span>
        </li>
      ))}
    </ol>
  );
}

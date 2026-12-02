import { useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import type { Rule, Supplier } from '@/lib/types';
import { RULES } from '@/lib/types';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PassFail, PersonChip, EmptyState, usePermText, ColumnBadge, ApprovalBadge } from '@/components/common';
import { EvidenceForm, EvidenceCard } from '@/components/evidence';
import { PacketEditor } from '@/components/packet-editor';
import { OriginalBox, ReplacementBox } from '@/components/decision';
import { originalRecord } from '@/store/store';
import { canEditPacket, type PermResult } from '@/lib/permissions';
import { diffDays } from '@/lib/dates';
import { gapColumn } from '@/lib/rules';
import { personName } from '@/data/seed';
import { useState } from 'react';
import { toast } from 'sonner';
import { Database, FileSignature, Archive, ShieldCheck, Lock } from 'lucide-react';

const SOURCE: Record<Rule, { key: 'integ.m365.name' | 'integ.docusign.name'; icon: typeof Database }> = {
  insurance: { key: 'integ.m365.name', icon: Archive },
  safety_certificate: { key: 'integ.m365.name', icon: Archive },
  dpa: { key: 'integ.docusign.name', icon: FileSignature },
};

function RuleEvidence({ s, rule }: { s: Supplier; rule: Rule }) {
  const { t, fmtDate } = useI18n();
  if (rule === 'insurance') return <span>{s.insurer} · <span className="id-mono">{s.policyNumber}</span> · {t('field.expiryDate')} {fmtDate(s.insuranceExpiry)}</span>;
  if (rule === 'safety_certificate')
    return s.safetyCertificate ? <span>{s.safetyIssuer} · <span className="id-mono">{s.safetyRef}</span> · {t('field.issueDate')} {fmtDate(s.safetyIssueDate)}</span> : <span className="text-bad">{t('drawer.noCertificate')}</span>;
  return s.dpaSigned ? <span><span className="id-mono">{s.docusignEnvelope}</span> · {t('field.signedDate')} {fmtDate(s.dpaSignedDate)}</span> : <span className="text-bad">{t('drawer.noDpa')}</span>;
}

export function SupplierDrawer({ supplierId, onClose, tab, onTab }: { supplierId: string | null; onClose: () => void; tab: string; onTab: (t: string) => void }) {
  const { t, tk, fmtDate, fmtEur } = useI18n();
  const store = useStore();
  const permText = usePermText();
  const s = supplierId ? store.supplier(supplierId) : undefined;
  const [formRule, setFormRule] = useState<Rule | null>(null);
  const reviewDate = store.state.lastRun.reviewDate;
  const results = s ? store.summary.bySupplier[s.id] : [];
  const gaps = s ? store.state.gaps.filter((g) => g.supplierId === s.id) : [];
  const unresolved = gaps.filter((g) => !g.resolvedAt);

  return (
    <Sheet open={!!s} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto border-l border-border bg-card p-0 sm:max-w-[640px]" data-testid="drawer-supplier">
        {s && (
          <>
            <SheetHeader className="space-y-0 border-b border-border bg-background/60 px-6 pb-4 pt-5 text-left">
              <div className="flex items-center gap-2">
                <span className="id-mono text-muted-foreground" data-testid="text-supplier-id">{s.id}</span>
                <span className="text-muted-foreground">·</span>
                <span className="text-xs text-muted-foreground">{tk('category.' + s.category)}</span>
              </div>
              <SheetTitle className="text-xl tracking-tight" data-testid="text-supplier-name">{s.name}</SheetTitle>
              <SheetDescription asChild>
                <div className="grid grid-cols-4 gap-3 pt-3 text-xs">
                  <div><div className="text-muted-foreground">{t('field.site')}</div><div className="font-medium text-foreground">{s.site}</div></div>
                  <div><div className="text-muted-foreground">{t('field.sapVendor')}</div><div className="id-mono text-foreground">{s.sapVendor}</div></div>
                  <div><div className="text-muted-foreground">{t('field.annualSpend')}</div><div className="tabular font-medium text-foreground">{fmtEur(s.annualSpend)}</div></div>
                  <div><div className="text-muted-foreground">{t('field.owner')}</div><div className="text-foreground"><PersonChip id={s.ownerId} /></div></div>
                  <div className="col-span-4 text-muted-foreground">{t('field.contact')}: <span className="id-mono text-foreground">{s.contactEmail}</span></div>
                </div>
              </SheetDescription>
            </SheetHeader>
            <Tabs value={tab} onValueChange={onTab} className="px-6 pb-8 pt-4">
              <TabsList className="mb-4 h-9 w-full justify-start bg-muted/70">
                <TabsTrigger value="rules" data-testid="tab-rules">{t('drawer.rules')}</TabsTrigger>
                <TabsTrigger value="documents" data-testid="tab-documents">{t('drawer.documents')}</TabsTrigger>
                <TabsTrigger value="remediation" data-testid="tab-remediation">
                  {t('drawer.remediation')}
                  {unresolved.length > 0 && <span className="ml-1.5 rounded bg-bad/15 px-1 text-[10px] font-semibold text-bad">{unresolved.length}</span>}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="rules" className="space-y-2">
                <p className="mb-3 text-xs text-muted-foreground">{t('drawer.rulesAt', { date: fmtDate(reviewDate) })}</p>
                {results.map((r, i) => {
                  const Src = SOURCE[r.rule];
                  const days = r.rule === 'insurance' && !r.pass ? diffDays(s.insuranceExpiry, reviewDate) : 0;
                  return (
                    <div key={r.rule} className="rounded-md border border-border bg-background/50 p-3 rise" style={{ animationDelay: i * 50 + 'ms' }} data-testid={'rule-row-' + r.rule}>
                      <div className="flex items-center justify-between">
                        <div className="text-sm font-medium">{tk('rule.' + r.rule)}</div>
                        <PassFail pass={r.pass} />
                      </div>
                      <div className="mt-1 text-xs text-foreground/80"><RuleEvidence s={s} rule={r.rule} /></div>
                      {!r.pass && <div className="mt-1 text-xs font-medium text-bad">{tk('issue.' + r.issue)}{days > 0 && ' · ' + t('gap.daysSince', { n: days })}</div>}
                      <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground"><Src.icon className="size-3" />{t('drawer.source')}: {t(Src.key)}{r.rule !== 'dpa' && ' · ' + t('integ.sap.name')}</div>
                    </div>
                  );
                })}
              </TabsContent>

              <TabsContent value="documents" className="space-y-5">
                <div>
                  <div className="eyebrow mb-2">{t('drawer.onFile')}</div>
                  <div className="grid grid-cols-3 gap-2">
                    {RULES.map((r) => <OriginalBox key={r} rec={originalRecord(s, r, reviewDate)} />)}
                  </div>
                </div>
                {s.superseded.length > 0 && (
                  <div>
                    <div className="eyebrow mb-2">{t('drawer.supersededTitle')}</div>
                    <div className="space-y-3">
                      {s.superseded.map((x) => (
                        <div key={x.gapId} className="grid grid-cols-2 gap-2" data-testid={'superseded-' + x.gapId}>
                          <OriginalBox rec={x.original} superseded />
                          <ReplacementBox ev={x.replacement} rule={x.rule} reviewDate={reviewDate} approved />
                          <div className="col-span-2 text-[11px] text-muted-foreground">{t('drawer.approvedBy', { name: personName(x.approvedBy), date: fmtDate(x.approvedAt) })}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {unresolved.some((g) => g.packet.evidence) && (
                  <div>
                    <div className="eyebrow mb-2">{t('drawer.proposed')}</div>
                    <div className="space-y-2">
                      {unresolved.filter((g) => g.packet.evidence).map((g) => (
                        <div key={g.id}>
                          <div className="mb-1 flex items-center gap-2 text-xs"><ColumnBadge column={gapColumn(g)} /><ApprovalBadge status={g.packet.approvalStatus} /></div>
                          <EvidenceCard ev={g.packet.evidence!} rule={g.rule} reviewDate={reviewDate} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <div className="eyebrow mb-2">{t('drawer.addRenewed')}</div>
                  <AddRenewed s={s} formRule={formRule} setFormRule={setFormRule} permText={permText} />
                </div>
              </TabsContent>

              <TabsContent value="remediation" className="space-y-6">
                {gaps.length === 0 && <EmptyState icon={<ShieldCheck />} title={t('drawer.noGapsTitle')} body={t('drawer.noGapsBody')} />}
                {gaps.map((g) => (
                  <div key={g.id} className="rounded-lg border border-border bg-background/40 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <div className="text-sm font-semibold">{tk('gapTitle.' + g.rule + '.' + g.issue)}</div>
                      <span className="text-xs text-muted-foreground">{t('field.detected')} {fmtDate(g.detectedAt)}</span>
                    </div>
                    <PacketEditor gap={g} />
                  </div>
                ))}
              </TabsContent>
            </Tabs>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function AddRenewed({ s, formRule, setFormRule, permText }: { s: Supplier; formRule: Rule | null; setFormRule: (r: Rule) => void; permText: (p: PermResult) => string }) {
  const { t, tk } = useI18n();
  const store = useStore();
  const reviewDate = store.state.lastRun.reviewDate;
  const openGaps = store.state.gaps.filter((g) => g.supplierId === s.id && !g.resolvedAt);
  const rule: Rule = formRule ?? openGaps[0]?.rule ?? 'insurance';
  const gap = openGaps.find((g) => g.rule === rule);
  const perm: PermResult = !gap ? { allowed: false, reasonKey: 'reason.noGap' } : canEditPacket(store.me, gap, 'attach_evidence');
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {RULES.map((r) => {
          const has = openGaps.some((g) => g.rule === r);
          return (
            <button key={r} onClick={() => setFormRule(r)} data-testid={'button-renew-rule-' + r} className={'rounded-full border px-2.5 py-1 text-xs transition ' + (r === rule ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:border-primary/40')}>
              {tk('doc.' + r)}{has && <span className="ml-1 inline-block size-1.5 rounded-full bg-bad align-middle" />}
            </button>
          );
        })}
      </div>
      {!perm.allowed && (
        <div className="flex items-center gap-2 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground" data-testid="text-renew-disabled">
          <Lock className="size-3.5" />{permText(perm)}
        </div>
      )}
      <EvidenceForm
        key={rule}
        defaultRule={rule}
        lockRule
        reviewDate={reviewDate}
        disabled={!perm.allowed}
        submitLabel={t('drawer.attachToGap')}
        onSubmit={(ev) => {
          if (gap && store.updatePacket(gap.id, { evidence: ev }) === 'ok') toast.success(t('toast.evidenceAttached'), { description: s.name + ' · ' + ev.reference });
        }}
      />
    </div>
  );
}

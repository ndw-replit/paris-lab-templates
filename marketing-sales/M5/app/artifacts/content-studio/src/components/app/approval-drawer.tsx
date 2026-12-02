import { useState } from 'react';
import { CheckCircle2, Gavel, Info, ShieldAlert, XCircle } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useI18n, type TKey } from '@/i18n/use-i18n';
import { baselineContent } from '@/data/seed';
import { isSodBlocked } from '@/lib/permissions';
import { fullName, personById } from '@/lib/people';
import type { PageContent, RefreshItem } from '@/lib/types';
import { guardDecide } from '@/lib/workflow';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/store/workspace';
import { GatedButton } from './gated-button';
import { Markdown } from './markdown';
import { StatusBadge } from './status-badge';

export function ApprovalDrawer({ refresh, open, onOpenChange }: { refresh: RefreshItem; open: boolean; onOpenChange: (o: boolean) => void }) {
  const ws = useWorkspace();
  const i = useI18n();
  const { t } = i;
  const { toast } = useToast();
  const page = ws.data.pages.find((p) => p.id === refresh.pageId)!;
  const subNo = refresh.submittedVersion ?? refresh.versions.length;
  const sub = refresh.versions.find((v) => v.number === subNo);
  const prev = refresh.versions.find((v) => v.number === subNo - 1);
  const [base, setBase] = useState<'previous' | 'live'>(prev ? 'previous' : 'live');
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const check = guardDecide(ws.person, refresh);
  const sod = isSodBlocked(ws.person, refresh);
  const left: PageContent = base === 'previous' && prev ? prev.content : { ...baselineContent[page.id], keyword: page.keyword };

  const approve = () => { const n = ws.approve(page.id); toast({ title: t('toast.approved', { n }), description: page.url }); onOpenChange(false); };
  const reject = () => {
    setTouched(true);
    if (!reason.trim()) return;
    const n = ws.reject(page.id, reason.trim());
    toast({ title: t('toast.rejected', { n }), description: reason.trim() });
    setRejecting(false); setReason(''); setTouched(false); onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-[960px]">
        <SheetHeader className="space-y-1 border-b px-6 py-4 text-left">
          <div className="flex items-center gap-2"><Gavel className="h-4 w-4 text-primary" /><SheetTitle className="text-base">{t('ap.title')}</SheetTitle><StatusBadge status={refresh.status} /></div>
          <SheetDescription className="font-mono text-xs text-primary">{page.url}</SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {sod && (
            <div className="mb-4 flex gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3" data-testid="notice-sod">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <p className="text-[13px] font-medium text-destructive">{t('reason.sod')}</p>
            </div>
          )}
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <span className="text-xs text-muted-foreground">{t('ap.compareWith')}</span>
            <Select value={base} onValueChange={(v) => setBase(v as 'previous' | 'live')}>
              <SelectTrigger className="h-8 w-[200px] text-xs" data-testid="select-compare-base"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="previous" disabled={!prev} className="text-xs">{t('ap.previous')}{prev ? ` (v${prev.number})` : ''}</SelectItem>
                <SelectItem value="live" className="text-xs">{t('ap.live')}</SelectItem>
              </SelectContent>
            </Select>
            {!prev && <span className="text-[11px] text-muted-foreground">{t('ap.noPrevious')}</span>}
          </div>
          {sub ? (
            <div className="overflow-hidden rounded-lg border">
              <div className="grid grid-cols-2 border-b bg-muted/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <div className="px-3 py-2">{base === 'previous' && prev ? t('common.version', { n: prev.number }) : t('ap.live')}</div>
                <div className="border-l px-3 py-2 text-primary">{t('ap.submitted', { n: sub.number })} · {fullName(personById(sub.savedBy))}</div>
              </div>
              <CompareRow label="ed.keyword" a={left.keyword} b={sub.content.keyword} />
              <CompareRow label="ed.titleField" a={left.title} b={sub.content.title} />
              <CompareRow label="ed.description" a={left.description} b={sub.content.description} />
              <CompareRow label="ed.headings" a={left.headings.join('\n')} b={sub.content.headings.join('\n')} list />
              <CompareRow label="ed.body" a={left.body} b={sub.content.body} md />
              <CompareRow label="ed.faq" a={left.faq.map((f) => `**${f.question}**\n${f.answer}`).join('\n\n')} b={sub.content.faq.map((f) => `**${f.question}**\n${f.answer}`).join('\n\n')} md />
            </div>
          ) : null}

          <div className="mt-5">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('ap.history')}</p>
            {refresh.decisions.length === 0 ? <p className="text-xs text-muted-foreground">{t('ap.noHistory')}</p> : (
              <ol className="space-y-2 border-l pl-4">
                {[...refresh.decisions].reverse().map((d, idx) => (
                  <li key={idx} className="relative text-xs">
                    <span className={cn('absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-card', d.kind === 'approve' ? 'bg-[hsl(var(--success))]' : d.kind === 'reject' ? 'bg-destructive' : 'bg-accent')} />
                    <span className="font-medium">{t(`ap.decision.${d.kind}` as TKey, { n: d.version })}</span>
                    <span className="text-muted-foreground"> · {fullName(personById(d.by))} · {i.dateTime(d.at)}</span>
                    {d.reason && <p className="mt-0.5 rounded bg-destructive/5 px-2 py-1 text-destructive">{d.reason}</p>}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        <div className="border-t bg-muted/40 px-6 py-4">
          {rejecting && (
            <div className="mb-3">
              <label className="mb-1 block text-xs font-medium" htmlFor="reject-reason">{t('ap.reason')}</label>
              <Textarea id="reject-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} placeholder={t('ap.reasonHint')} data-testid="input-reject-reason" className="bg-card" />
              {touched && !reason.trim() && <p className="mt-1 text-xs text-destructive">{t('ap.reasonRequired')}</p>}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <p className="mr-auto flex max-w-md items-center gap-1.5 text-[11px] text-muted-foreground"><Info className="h-3.5 w-3.5 shrink-0" />{t('ap.noPublish')}</p>
            {rejecting ? (
              <>
                <Button variant="ghost" size="sm" onClick={() => { setRejecting(false); setTouched(false); }}>{t('common.cancel')}</Button>
                <GatedButton check={check} size="sm" variant="destructive" onClick={reject} data-testid="button-confirm-reject"><XCircle className="h-3.5 w-3.5" />{t('ap.confirmReject')}</GatedButton>
              </>
            ) : (
              <>
                <GatedButton check={check} size="sm" variant="outline" onClick={() => setRejecting(true)} data-testid="button-reject"><XCircle className="h-3.5 w-3.5" />{t('ap.reject')}</GatedButton>
                <GatedButton check={check} size="sm" onClick={approve} data-testid="button-approve" className="bg-[hsl(var(--success))] border-[hsl(var(--success))] text-white hover:bg-[hsl(var(--success))]/90"><CheckCircle2 className="h-3.5 w-3.5" />{t('ap.approve')}</GatedButton>
              </>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function CompareRow({ label, a, b, md, list }: { label: TKey; a: string; b: string; md?: boolean; list?: boolean }) {
  const { t } = useI18n();
  const changed = a.trim() !== b.trim();
  const render = (s: string) => md ? <Markdown source={s || '—'} /> : list ? (
    <ul className="list-disc space-y-0.5 pl-4 text-[12.5px]">{s ? s.split('\n').map((x, k) => <li key={k}>{x}</li>) : <li className="list-none text-muted-foreground">—</li>}</ul>
  ) : <p className="text-[12.5px]">{s || '—'}</p>;
  return (
    <div className="border-b last:border-b-0">
      <div className="flex items-center justify-between bg-card px-3 pt-2">
        <span className="text-[11px] font-medium text-muted-foreground">{t(label)}</span>
        <span className={cn('rounded px-1.5 text-[10px] font-semibold uppercase', changed ? 'bg-[hsl(var(--accent-soft))] text-[hsl(32_70%_32%)]' : 'text-muted-foreground/60')}>{t(changed ? 'ap.changed' : 'ap.unchanged')}</span>
      </div>
      <div className="grid grid-cols-2">
        <div className="max-h-72 overflow-auto px-3 py-2 text-muted-foreground">{render(a)}</div>
        <div className={cn('max-h-72 overflow-auto border-l px-3 py-2', changed && 'bg-[hsl(var(--success))]/[0.04]')}>{render(b)}</div>
      </div>
    </div>
  );
}

import { useMemo, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { ArrowDown, ArrowUp, ArrowUpDown, FileText, Upload, Search, FileUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useT, type TKey } from '@/i18n/translations';
import { useWorkspace } from '@/store/workspace';
import { PEOPLE, SITES, personName, type Clause, type Contract, type ExtractionStatus, type Site } from '@/data/seed';
import { EmptyState, ExtractBadge, PageHeader, PermButton, PersonChip, usePageTitle } from '@/components/common';
import { cn } from '@/lib/utils';

type SortKey = 'title' | 'counterparty' | 'term' | 'owner' | 'status';

export function parseClauses(text: string): Clause[] {
  const out: Clause[] = [];
  const re = /^\s*(?:clause\s+|article\s+)?(\d+(?:\.\d+)+|\d+)\.?\s+([^:\n]{1,60}?)\s*:\s*(.+)$/i;
  text.split(/\r?\n/).forEach((line) => {
    const m = line.match(re);
    if (m) out.push({ ref: m[1], heading: m[2].trim(), text: m[3].trim() });
    else if (out.length && line.trim() && !/^\s*#/.test(line)) {
      const last = out[out.length - 1];
      if (!/^\s*(?:clause\s+)?\d/i.test(line)) last.text = `${last.text} ${line.trim()}`;
    }
  });
  return out;
}

export default function DocumentsPage() {
  usePageTitle('nav.documents');
  const ws = useWorkspace();
  const { t, date } = useT();
  const [, navigate] = useLocation();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'all' | ExtractionStatus>('all');
  const [site, setSite] = useState<'all' | Site>('all');
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: 'title', dir: 1 });
  const [uploadOpen, setUploadOpen] = useState(false);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    const val = (c: Contract) =>
      sort.k === 'title' ? c.title : sort.k === 'counterparty' ? c.counterparty : sort.k === 'term' ? c.keyTerms.termEnd : sort.k === 'owner' ? personName(c.ownerId) : c.extractionStatus;
    return ws.contracts
      .filter((c) => (!s || `${c.title} ${c.counterparty}`.toLowerCase().includes(s)) && (status === 'all' || c.extractionStatus === status) && (site === 'all' || c.site === site))
      .sort((a, b) => val(a).localeCompare(val(b)) * sort.dir);
  }, [ws.contracts, q, status, site, sort]);

  const Th = ({ k, label, className }: { k: SortKey; label: string; className?: string }) => (
    <th className={cn('px-3 py-2.5 text-left', className)}>
      <button onClick={() => setSort((s) => ({ k, dir: s.k === k ? ((s.dir * -1) as 1 | -1) : 1 }))} className="inline-flex items-center gap-1 hover:text-foreground" data-testid={`sort-${k}`}>
        {label}
        {sort.k === k ? sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" /> : <ArrowUpDown className="h-3 w-3 opacity-40" />}
      </button>
    </th>
  );

  return (
    <div>
      <PageHeader
        eyebrow={t('nav.documents')}
        title={t('docs.heading')}
        sub={t('docs.sub')}
        actions={
          <PermButton action="upload" onClick={() => setUploadOpen(true)} data-testid="button-upload">
            <Upload className="h-4 w-4" />
            {t('docs.upload')}
          </PermButton>
        }
      />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative w-[300px]">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('docs.filter')} className="h-9 bg-card pl-8" data-testid="input-filter-documents" />
        </div>
        <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
          <SelectTrigger className="h-9 w-[200px] bg-card" data-testid="select-filter-extraction"><span className="mr-1 text-muted-foreground">{t('field.extraction')}:</span><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('common.all')}</SelectItem>
            {(['extracted', 'in_review', 'not_extracted'] as ExtractionStatus[]).map((s) => <SelectItem key={s} value={s}>{t(`extract.${s}`)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={site} onValueChange={(v) => setSite(v as typeof site)}>
          <SelectTrigger className="h-9 w-[180px] bg-card" data-testid="select-filter-site"><span className="mr-1 text-muted-foreground">{t('field.site')}:</span><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('common.all')}</SelectItem>
            {SITES.map((s) => <SelectItem key={s} value={s}>{t(`site.${s}`)}</SelectItem>)}
          </SelectContent>
        </Select>
        <span className="ml-auto text-[12px] text-muted-foreground num">{t('common.showing', { n: rows.length, total: ws.contracts.length })}</span>
      </div>

      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <table className="w-full text-[13px]" data-testid="table-documents">
          <thead className="border-b bg-muted/40 text-[11.5px] font-semibold text-muted-foreground">
            <tr>
              <Th k="title" label={t('field.title')} />
              <Th k="counterparty" label={t('field.counterparty')} />
              <Th k="term" label={t('field.term')} />
              <Th k="owner" label={t('field.documentOwner')} />
              <th className="px-3 py-2.5 text-left">{t('field.obligations')}</th>
              <Th k="status" label={t('field.extraction')} />
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((c) => {
              const n = ws.obligations.filter((o) => o.contractId === c.id).length;
              return (
                <tr key={c.id} onClick={() => navigate(`/documents/${c.id}`)} className="row-hover cursor-pointer" data-testid={`row-document-${c.id}`}>
                  <td className="max-w-[420px] px-3 py-3">
                    <div className="flex items-start gap-2.5">
                      <FileText className="mt-0.5 h-4 w-4 shrink-0 text-primary/70" />
                      <div className="min-w-0">
                        <div className="truncate font-medium">{c.title}</div>
                        <div className="truncate font-mono text-[11px] text-muted-foreground">{c.file}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <div>{c.counterparty}</div>
                    <div className="text-[11.5px] text-muted-foreground">{t(`site.${c.site}`)}</div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 num">{date(c.keyTerms.termStart)} – {date(c.keyTerms.termEnd)}</td>
                  <td className="px-3 py-3"><PersonChip id={c.ownerId} /></td>
                  <td className="px-3 py-3 num">{n} · <span className="text-muted-foreground">{c.clauses.length} {t('field.clauses').toLowerCase()}</span></td>
                  <td className="px-3 py-3"><ExtractBadge status={c.extractionStatus} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && (
          <EmptyState icon={FileText} title={t('docs.empty')} action={<Button variant="outline" size="sm" onClick={() => { setQ(''); setStatus('all'); setSite('all'); }} data-testid="button-clear-filters">{t('common.clear')}</Button>} />
        )}
      </div>
      {uploadOpen && <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} />}
    </div>
  );
}

function UploadDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const ws = useWorkspace();
  const { t } = useT();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  const [counterparty, setCounterparty] = useState('');
  const [site, setSite] = useState<Site>('lyon');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [ownerId, setOwnerId] = useState('p-elise');
  const [fileName, setFileName] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState<TKey | null>(null);
  const clauses = useMemo(() => parseClauses(text), [text]);

  const onFile = (f: File | undefined) => {
    if (!f) return;
    setFileName(f.name);
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      setText(content);
      if (!title) {
        const firstLine = content.split(/\r?\n/).find((l) => l.trim())?.replace(/^#+\s*/, '').trim();
        if (firstLine && !/^\s*(clause\s+)?\d/i.test(firstLine)) setTitle(firstLine.slice(0, 140));
      }
    };
    reader.readAsText(f);
  };

  const submit = () => {
    if (!title.trim() || !counterparty.trim() || !start || !end) return setError('docs.required');
    if (clauses.length === 0) return setError('docs.noClauses');
    const id = ws.uploadDocument({
      title: title.trim(),
      counterparty: counterparty.trim(),
      site,
      termStart: start,
      termEnd: end,
      ownerId,
      file: `Uploads / ${fileName || `${counterparty.trim()}.md`}`,
      clauses,
    });
    onOpenChange(false);
    toast({ title: t('docs.uploaded'), description: t('docs.uploadedBody', { title: counterparty.trim() }) });
    navigate(`/documents/${id}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>{t('docs.uploadTitle')}</DialogTitle>
          <DialogDescription>{t('docs.uploadDesc')}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="u-title">{t('field.title')}</Label>
            <Input id="u-title" value={title} onChange={(e) => { setTitle(e.target.value); setError(null); }} placeholder={t('docs.titleHint')} data-testid="input-upload-title" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="u-cp">{t('field.counterparty')}</Label>
            <Input id="u-cp" value={counterparty} onChange={(e) => { setCounterparty(e.target.value); setError(null); }} placeholder={t('docs.counterpartyHint')} data-testid="input-upload-counterparty" />
          </div>
          <div className="space-y-1.5">
            <Label>{t('field.site')}</Label>
            <Select value={site} onValueChange={(v) => setSite(v as Site)}>
              <SelectTrigger data-testid="select-upload-site"><SelectValue /></SelectTrigger>
              <SelectContent>{SITES.map((s) => <SelectItem key={s} value={s}>{t(`site.${s}`)}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="u-start">{t('field.termStart')}</Label>
            <Input id="u-start" type="date" value={start} onChange={(e) => { setStart(e.target.value); setError(null); }} data-testid="input-upload-start" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="u-end">{t('field.termEnd')}</Label>
            <Input id="u-end" type="date" value={end} onChange={(e) => { setEnd(e.target.value); setError(null); }} data-testid="input-upload-end" />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label>{t('field.documentOwner')}</Label>
            <Select value={ownerId} onValueChange={setOwnerId}>
              <SelectTrigger data-testid="select-upload-owner"><SelectValue /></SelectTrigger>
              <SelectContent>{PEOPLE.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label>{t('docs.fileLabel')}</Label>
            <div className="flex items-center gap-3 rounded-md border border-dashed bg-muted/30 p-3">
              <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} data-testid="button-choose-file">
                <FileUp className="h-3.5 w-3.5" />
                {t('docs.chooseFile')}
              </Button>
              <span className="truncate font-mono text-[12px] text-muted-foreground">{fileName || t('docs.noFile')}</span>
              <input ref={fileRef} type="file" accept=".txt,.md,text/plain,text/markdown" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} data-testid="input-upload-file" />
            </div>
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="u-text">{t('docs.pasteLabel')}</Label>
            <Textarea id="u-text" rows={6} value={text} onChange={(e) => { setText(e.target.value); setError(null); }} placeholder={t('docs.pasteHint')} className="font-mono text-[12px]" data-testid="input-upload-text" />
            <div className={cn('text-[12px]', clauses.length ? 'text-[hsl(var(--ok))]' : 'text-muted-foreground')} data-testid="text-clauses-found">{t('docs.clausesFound', { n: clauses.length })}</div>
          </div>
        </div>
        {error && <p className="rounded-md bg-[hsl(var(--danger-soft))] p-2.5 text-[12.5px] text-[hsl(var(--danger))]" data-testid="error-upload">{t(error)}</p>}
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
          <Button onClick={submit} data-testid="button-submit-upload"><Upload className="h-4 w-4" />{t('docs.uploadSubmit')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

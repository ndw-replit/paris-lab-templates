import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Building2, FileText, FileCheck2, Search, ScrollText } from 'lucide-react';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { useI18n } from '@/i18n/I18nProvider';
import { useWorkspace } from '@/state/workspace';
import { ReviewStatusBadge } from '@/components/status-badge';
import { invoiceLabel } from '@/domain/auditFormat';

export function GlobalSearch() {
  const { t, fmt } = useI18n();
  const { allRows, data } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [, navigate] = useLocation();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    navigate(href);
  };
  const inv = (key: string) => `/inbox?invoice=${encodeURIComponent(key)}`;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-testid="button-search"
        className="flex h-8 w-full max-w-[360px] items-center gap-2 rounded-md border border-border bg-card px-2.5 text-[12px] text-muted-foreground transition-colors hover:border-primary/30"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="flex-1 truncate text-left">{t('header.search')}</span>
        <kbd className="hidden rounded border border-border bg-muted px-1 text-[10px] font-medium lg:inline">Ctrl K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder={t('header.search')} data-testid="input-search" />
        <CommandList className="max-h-[420px]">
          <CommandEmpty>{t('header.searchEmpty')}</CommandEmpty>
          <CommandGroup heading={t('header.searchGroup.invoices')}>
            {allRows.map((r) => (
              <CommandItem
                key={r.invoice.key}
                value={[r.invoice.key, r.invoice.current.supplier, r.receivedPo ?? '', r.invoice.linkedPo ?? '', r.invoice.current.description].join(' ')}
                onSelect={() => go(inv(r.invoice.key))}
                className="gap-2"
              >
                <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="font-medium">{invoiceLabel(r.invoice.key, fmt)}</span>
                <span className="truncate text-muted-foreground">{r.invoice.current.supplier}</span>
                <span className="ml-auto tnum text-xs">{fmt.money(r.invoice.current.amount)}</span>
                <ReviewStatusBadge status={r.reviewStatus} />
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t('header.searchGroup.suppliers')}>
            {data.suppliers.map((s) => (
              <CommandItem key={s.name} value={`supplier ${s.name} ${s.category}`} onSelect={() => go(`/inbox?supplier=${encodeURIComponent(s.name)}`)} className="gap-2">
                <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="font-medium">{s.name}</span>
                <span className="truncate text-muted-foreground">{s.category}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t('header.searchGroup.purchaseOrders')}>
            {data.purchaseOrders.map((p) => {
              const row = allRows.find((r) => r.match.effectivePo === p.poNumber || r.receivedPo === p.poNumber);
              return (
                <CommandItem
                  key={p.poNumber}
                  value={`po ${p.poNumber} ${p.supplier} ${p.costCentre}`}
                  onSelect={() => go(row ? inv(row.invoice.key) : `/inbox?supplier=${encodeURIComponent(p.supplier)}`)}
                  className="gap-2"
                >
                  <FileCheck2 className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="font-medium">{p.poNumber}</span>
                  <span className="truncate text-muted-foreground">{p.supplier} · {p.costCentre}</span>
                  <span className="ml-auto tnum text-xs">{fmt.money(p.amount)}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
          <CommandGroup heading={t('header.searchGroup.resolutions')}>
            {data.resolutions.map((r) => (
              <CommandItem key={r.id} value={`resolution ${r.id} ${r.invoiceKey}`} onSelect={() => go(`/reviews?invoice=${encodeURIComponent(r.invoiceKey)}`)} className="gap-2">
                <ScrollText className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="font-medium">{r.id}</span>
                <span className="truncate text-muted-foreground">{invoiceLabel(r.invoiceKey, fmt)}</span>
                <ReviewStatusBadge status={r.status} className="ml-auto" />
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}

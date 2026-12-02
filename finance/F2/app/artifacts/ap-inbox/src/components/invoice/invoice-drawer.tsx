import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ReviewStatusBadge } from '@/components/status-badge';
import { ResolutionPanel } from '@/components/resolution/resolution-panel';
import { useI18n } from '@/i18n/I18nProvider';
import { useWorkspace } from '@/state/workspace';
import { emailsFor } from '@/domain/selectors';
import { InvoiceTab } from './invoice-tab';
import { PoTab } from './po-tab';
import { MailList } from './mail-tab';

export function InvoiceDrawer({ invoiceKey, onClose }: { invoiceKey: string | null; onClose: () => void }) {
  const { t, fmt } = useI18n();
  const { getRow, data } = useWorkspace();
  const row = invoiceKey ? getRow(invoiceKey) : undefined;
  return (
    <Sheet open={!!row} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-hidden bg-background p-0 sm:max-w-[680px]">
        {row && (
          <>
            <SheetHeader className="border-b border-border bg-card px-5 pb-3 pt-4 text-left">
              <div className="flex items-center gap-2 pr-8">
                <SheetTitle className="text-[17px] font-semibold tracking-tight" data-testid="text-drawer-invoice">{row.invoice.invoiceNumber}</SheetTitle>
                <ReviewStatusBadge status={row.reviewStatus} />
              </div>
              <SheetDescription className="text-[12px]">
                {row.invoice.current.supplier} · {t('field.receivedDate')} {fmt.date(row.invoice.receivedDate)} · <span className="tnum font-medium text-foreground">{fmt.money(row.invoice.current.amount)}</span>
              </SheetDescription>
            </SheetHeader>
            <Tabs defaultValue="invoice" key={row.invoice.key} className="flex min-h-0 flex-1 flex-col">
              <TabsList className="mx-5 mt-3 grid h-9 grid-cols-4">
                <TabsTrigger value="invoice" className="text-xs" data-testid="tab-invoice">{t('drawer.tab.invoice')}</TabsTrigger>
                <TabsTrigger value="po" className="text-xs" data-testid="tab-po">{t('drawer.tab.po')}</TabsTrigger>
                <TabsTrigger value="mail" className="text-xs" data-testid="tab-mail">{t('drawer.tab.mail')} <span className="tnum ml-1 text-muted-foreground">{emailsFor(data, row.invoice.key).length}</span></TabsTrigger>
                <TabsTrigger value="resolution" className="text-xs" data-testid="tab-resolution">{t('drawer.tab.resolution')}</TabsTrigger>
              </TabsList>
              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
                <TabsContent value="invoice" className="mt-0 rise"><InvoiceTab row={row} /></TabsContent>
                <TabsContent value="po" className="mt-0 rise"><PoTab row={row} /></TabsContent>
                <TabsContent value="mail" className="mt-0 rise"><MailList invoiceKey={row.invoice.key} /></TabsContent>
                <TabsContent value="resolution" className="mt-0 rise"><ResolutionPanel invoiceKey={row.invoice.key} /></TabsContent>
              </div>
            </Tabs>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

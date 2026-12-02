import { createPortal } from 'react-dom';
import { Printer, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { brand } from '@/config/brand';
import { useI18n } from '@/i18n';
import { ASSET_BY_ID, recordLabelPrint, useCurrentUser } from '@/lib/store';
import type { Asset } from '@/lib/types';
import { EmptyState, Gated, useNotify } from './common';

export function qrValue(assetId: string): string {
  return window.location.origin + import.meta.env.BASE_URL + 'assets/' + assetId;
}

export function QrLabel({ asset }: { asset: Asset }) {
  const i18n = useI18n();
  return (
    <div className="qr-label flex w-full max-w-[340px] overflow-hidden rounded-md border-2 border-primary bg-white text-primary shadow-sm" data-testid={`label-${asset.id}`}>
      <div className="flex min-w-0 flex-1 flex-col p-3">
        <div className="flex items-center gap-1.5 border-b border-primary/20 pb-1.5">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-sm bg-primary text-[9px] font-bold text-white">{brand.logoInitials}</span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em]">{brand.shortName}</span>
        </div>
        <div className="mt-2 font-mono text-[20px] font-bold leading-none tracking-tight">{asset.id}</div>
        <div className="mt-1 text-[12px] font-semibold">{i18n.tk(`assetType.${asset.type}`)}</div>
        <div className="text-[11px]">{asset.site}</div>
        <div className="mt-auto pt-1 text-[10px] text-primary/70">
          {i18n.t('asset.location', { building: asset.building, zone: i18n.tk(`zone.${asset.zone}`) })}
        </div>
      </div>
      <div className="flex flex-col items-center justify-center gap-1 border-l border-dashed border-primary/30 bg-white p-2.5">
        <QRCodeSVG value={qrValue(asset.id)} size={92} fgColor={brand.colors.primary} bgColor="#FFFFFF" level="M" />
        <span className="text-[8.5px] uppercase tracking-[0.1em] text-primary/70">{i18n.t('labels.scan')}</span>
      </div>
    </div>
  );
}

export function LabelPrintDialog({ open, onOpenChange, assetIds }: { open: boolean; onOpenChange: (o: boolean) => void; assetIds: string[] }) {
  const i18n = useI18n();
  const { can, role } = useCurrentUser();
  const notify = useNotify();
  const assets = Array.from(new Set(assetIds)).map((id) => ASSET_BY_ID[id]).filter(Boolean);
  const reason = !can('labels.print') ? i18n.denyPermission('labels.print', role) : null;

  const print = () => {
    const res = recordLabelPrint(assets.map((a) => a.id));
    if (!res.ok) { notify.err(res.error); return; }
    notify.ok(i18n.t('labels.toastPrinted', { n: assets.length }));
    setTimeout(() => window.print(), 80);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[88dvh] overflow-hidden sm:max-w-[780px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-primary"><QrCode className="h-4 w-4" />{i18n.t('labels.previewTitle')}</DialogTitle>
            <DialogDescription>{i18n.t('labels.previewBody', { n: assets.length })}</DialogDescription>
          </DialogHeader>
          <div className="-mx-6 max-h-[56dvh] overflow-y-auto border-y border-border bg-muted/50 px-6 py-5">
            {assets.length === 0 ? (
              <EmptyState icon={QrCode} title={i18n.t('labels.emptyTitle')} body={i18n.t('labels.emptyBody')} compact />
            ) : (
              <div className="grid grid-cols-1 justify-items-center gap-4 sm:grid-cols-2">
                {assets.map((a) => <QrLabel key={a.id} asset={a} />)}
              </div>
            )}
          </div>
          <DialogFooter className="items-center gap-2 sm:justify-between">
            <span className="text-[12px] text-muted-foreground">{i18n.t('labels.deepLinkNote')}</span>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-close-labels">{i18n.t('common.close')}</Button>
              <Gated reason={reason}>
                <Button onClick={print} disabled={!!reason || assets.length === 0} data-testid="button-print-labels">
                  <Printer className="mr-1.5 h-4 w-4" />{i18n.t('labels.print', { n: assets.length })}
                </Button>
              </Gated>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {open && createPortal(<div className="print-sheet">{assets.map((a) => <QrLabel key={a.id} asset={a} />)}</div>, document.body)}
    </>
  );
}

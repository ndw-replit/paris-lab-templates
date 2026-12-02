import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useI18n } from '@/i18n';

export function SaveVersionDialog({ open, onOpenChange, nextNumber, onSave }: { open: boolean; onOpenChange: (o: boolean) => void; nextNumber: number; onSave: (name: string) => void }) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  useEffect(() => {
    if (open) setName('');
  }, [open]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[440px]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            onSave(name.trim());
          }}
        >
          <DialogHeader>
            <DialogTitle>{t('builder.saveVersionTitle', { n: nextNumber })}</DialogTitle>
            <DialogDescription>{t('builder.saveVersionBody')}</DialogDescription>
          </DialogHeader>
          <div className="my-4 space-y-1.5">
            <Label htmlFor="version-name" className="text-[12px]">{t('builder.versionName')}</Label>
            <Input id="version-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={t('builder.versionNameHint')} data-testid="input-version-name" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
            <Button type="submit" disabled={!name.trim()} data-testid="button-confirm-save-version">{t('builder.saveVersion')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { MODULE_IDS } from '@/data/modules';
import type { ModuleId, Prospect } from '@/data/types';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/i18n';
import { createPocFromTemplate } from '@/store/actions';
import { useAppState } from '@/store/store';
import { cn } from '@/lib/utils';

export function CreatePocDialog({ prospect, open, onOpenChange }: { prospect: Prospect; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useI18n();
  const { templates } = useAppState();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [choice, setChoice] = useState<ModuleId>(prospect.moduleId);
  useEffect(() => {
    if (open) setChoice(prospect.moduleId);
  }, [open, prospect.moduleId]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{t('createPoc.title')}</DialogTitle>
          <DialogDescription>{t('createPoc.body', { prospect: prospect.name })}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          {MODULE_IDS.map((m) => {
            const tpl = templates[m];
            const active = choice === m;
            return (
              <button key={m} type="button" onClick={() => setChoice(m)} data-testid={`option-template-${m}`}
                className={cn('flex items-center gap-3 rounded-lg border p-3 text-left transition-all', active ? 'border-primary bg-primary/[0.04] shadow-[0_0_0_3px_hsl(var(--primary)/0.08)]' : 'border-border hover:border-primary/30')}
              >
                <span className="h-9 w-1.5 rounded-full" style={{ background: tpl.accent }} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold">{t(`module.${m}.name`)}</span>
                  <span className="block text-[11.5px] text-muted-foreground">{t(`module.${m}.desc`)}</span>
                </span>
                <span className="text-[11px] text-muted-foreground">{t('createPoc.steps', { n: tpl.steps.length })}</span>
                {active && <Check className="h-4 w-4 text-primary" />}
              </button>
            );
          })}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
          <Button
            data-testid="button-confirm-create-poc"
            onClick={() => {
              createPocFromTemplate(prospect.id, choice);
              toast({ title: t('toast.pocCreated'), description: `${prospect.name} · ${t(`module.${choice}.name`)}` });
              onOpenChange(false);
              navigate(`/builder?prospect=${prospect.id}`);
            }}
          >
            {t('createPoc.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

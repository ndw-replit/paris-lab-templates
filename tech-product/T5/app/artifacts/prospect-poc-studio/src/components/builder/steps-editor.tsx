import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Guard } from '@/components/common/guard';
import { MODULE_WIDGETS } from '@/data/modules';
import type { Configuration, TourStep } from '@/data/types';
import { useI18n, type TKey } from '@/i18n';
import { uid } from '@/lib/id';
import { updateWorkingConfig } from '@/store/actions';
import { useBlurAudit } from './use-blur-audit';

export function StepsEditor({ prospectId, config, allowed, reason }: { prospectId: string; config: Configuration; allowed: boolean; reason: string }) {
  const { t, stepTitle, stepCallout } = useI18n();
  const audit = useBlurAudit(prospectId, 'steps');
  const widgets = MODULE_WIDGETS[config.moduleId] as readonly string[];
  const steps = config.steps;
  const count = (n: number) => t('builder.stepCount', { n });

  const setSteps = (next: TourStep[], withAudit = true) =>
    updateWorkingConfig(prospectId, { ...config, steps: next }, withAudit ? { field: 'steps', before: count(steps.length), after: count(next.length), kind: 'text' } : undefined);

  const patch = (id: string, p: Partial<TourStep>) => setSteps(steps.map((s) => (s.id === id ? { ...s, ...p } : s)), false);
  const move = (i: number, d: -1 | 1) => {
    const next = [...steps];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    updateWorkingConfig(prospectId, { ...config, steps: next }, { field: 'steps', before: `${i + 1}. ${stepTitle(steps[i])}`, after: `${i + d + 1}. ${stepTitle(steps[i])}`, kind: 'text' });
  };

  return (
    <div className="space-y-2">
      <AnimatePresence initial={false}>
        {steps.map((s, i) => (
          <motion.div key={s.id} layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }}
            className="rounded-lg border border-border bg-card p-2.5" data-testid={`step-${i}`}
          >
            <div className="mb-2 flex items-center gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold text-white" style={{ background: config.accent }}>{i + 1}</span>
              <Guard blocked={!allowed} reason={reason}>
                <div className="flex-1">
                  <Input value={stepTitle(s)} disabled={!allowed} data-testid={`input-step-title-${i}`} className="h-7 bg-background text-[12.5px] font-medium"
                    onFocus={(e) => audit.onFocus(e.target.value)} onBlur={(e) => audit.onBlur(e.target.value)}
                    onChange={(e) => patch(s.id, { title: e.target.value, titleKey: undefined })} />
                </div>
              </Guard>
              <div className="flex shrink-0 items-center">
                <Guard blocked={!allowed} reason={reason}>
                  <Button variant="ghost" size="icon" className="h-7 w-7" disabled={!allowed || i === 0} onClick={() => move(i, -1)} data-testid={`button-step-up-${i}`} aria-label={t('builder.moveUp')}><ArrowUp className="h-3.5 w-3.5" /></Button>
                </Guard>
                <Guard blocked={!allowed} reason={reason}>
                  <Button variant="ghost" size="icon" className="h-7 w-7" disabled={!allowed || i === steps.length - 1} onClick={() => move(i, 1)} data-testid={`button-step-down-${i}`} aria-label={t('builder.moveDown')}><ArrowDown className="h-3.5 w-3.5" /></Button>
                </Guard>
                <Guard blocked={!allowed} reason={reason}>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" disabled={!allowed} onClick={() => setSteps(steps.filter((x) => x.id !== s.id))} data-testid={`button-step-delete-${i}`} aria-label={t('builder.deleteStep')}><Trash2 className="h-3.5 w-3.5" /></Button>
                </Guard>
              </div>
            </div>
            <Guard blocked={!allowed} reason={reason}>
              <div className="w-full">
                <Textarea value={stepCallout(s)} disabled={!allowed} rows={2} data-testid={`input-step-callout-${i}`} className="min-h-[52px] bg-background text-[12px]"
                  onFocus={(e) => audit.onFocus(e.target.value)} onBlur={(e) => audit.onBlur(e.target.value)}
                  onChange={(e) => patch(s.id, { callout: e.target.value, calloutKey: undefined })} />
              </div>
            </Guard>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-[11px] text-muted-foreground">{t('builder.target2')}</span>
              <Guard blocked={!allowed} reason={reason}>
                <div className="flex-1">
                  <Select value={s.target} disabled={!allowed} onValueChange={(v) => updateWorkingConfig(prospectId, { ...config, steps: steps.map((x) => (x.id === s.id ? { ...x, target: v } : x)) }, {
                    field: 'steps', before: t(`widget.${config.moduleId}.${s.target}` as TKey), after: t(`widget.${config.moduleId}.${v}` as TKey), kind: 'text',
                  })}>
                    <SelectTrigger className="h-7 bg-background text-[12px]" data-testid={`select-step-target-${i}`}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {widgets.map((w) => <SelectItem key={w} value={w}>{t(`widget.${config.moduleId}.${w}` as TKey)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </Guard>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      {steps.length === 0 && <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-[12px] text-muted-foreground">{t('builder.noSteps')}</p>}
      <Guard blocked={!allowed} reason={reason}>
        <Button variant="outline" size="sm" className="w-full border-dashed" disabled={!allowed} data-testid="button-add-step"
          onClick={() => setSteps([...steps, { id: uid('step'), title: t('builder.newStepTitle'), callout: t('builder.newStepCallout'), target: widgets[0] }])}
        >
          <Plus className="mr-1.5 h-3.5 w-3.5" />{t('builder.addStep')}
        </Button>
      </Guard>
    </div>
  );
}

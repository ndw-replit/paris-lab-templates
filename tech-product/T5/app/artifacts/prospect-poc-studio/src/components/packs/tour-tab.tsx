import { Link } from 'wouter';
import { ArrowUpRight } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Guard } from '@/components/common/guard';
import { Panel } from '@/components/common/panel';
import { TourPlayer } from '@/components/tour/tour-player';
import type { Pack, Prospect } from '@/data/types';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/i18n';
import { editBlocker } from '@/lib/pack-rules';
import { setPackVersion } from '@/store/actions';
import { versionById, versionsFor } from '@/store/selectors';
import { useAppState } from '@/store/store';

export function TourTab({ pack, prospect }: { pack: Pack; prospect: Prospect }) {
  const s = useAppState();
  const i18n = useI18n();
  const { t, versionLabel, stepTitle, stepCallout } = i18n;
  const { toast } = useToast();
  const versions = versionsFor(s, prospect.id);
  const fixed = versionById(s, pack.versionId);
  const blocker = editBlocker(pack, s.currentPerson, 'editConfig', i18n);
  return (
    <div className="grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)]">
      <div className="space-y-4">
        <Panel title={t('pack.fixedVersion')}>
          <Label className="text-[11.5px] text-muted-foreground">{t('pack.chooseVersion')}</Label>
          <Guard blocked={!!blocker} reason={blocker ?? undefined}>
            <div className="mt-1.5 w-full">
              <Select value={pack.versionId} disabled={!!blocker} onValueChange={(v) => {
                setPackVersion(pack.id, v);
                const nv = versionById(s, v);
                toast({ title: t('toast.versionFixed'), description: nv ? `${prospect.name} · ${versionLabel(nv)}` : prospect.name });
              }}>
                <SelectTrigger className="h-8 bg-card text-[12.5px]" data-testid="select-pack-version"><SelectValue placeholder={t('pack.noVersion')} /></SelectTrigger>
                <SelectContent>
                  {versions.map((v) => <SelectItem key={v.id} value={v.id}>{versionLabel(v)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </Guard>
          <Link href={`/builder?prospect=${prospect.id}`} className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline" data-testid="link-pack-builder">
            {t('pack.editInBuilder')}<ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </Panel>
        {fixed && (
          <Panel title={t('pack.stepsTitle')} subtitle={t('builder.stepCount', { n: fixed.config.steps.length })} bodyClassName="p-0">
            <ol className="divide-y divide-border/60">
              {fixed.config.steps.map((st, idx) => (
                <li key={st.id} className="flex gap-3 px-4 py-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold text-white" style={{ background: fixed.config.accent }}>{idx + 1}</span>
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-semibold">{stepTitle(st)}</div>
                    <div className="text-[11.5px] leading-snug text-muted-foreground">{stepCallout(st)}</div>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        )}
      </div>
      <div className="min-w-0">
        {fixed ? <TourPlayer config={fixed.config} prospectName={prospect.name} /> : <Panel><p className="text-[12.5px] text-muted-foreground">{t('pack.noVersion')}</p></Panel>}
      </div>
    </div>
  );
}

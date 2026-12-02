import { useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, Layers, Timer } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { KpiCard } from '@/components/common/kpi-card';
import { PageHeader } from '@/components/common/page-header';
import { Panel } from '@/components/common/panel';
import { PersonAvatar } from '@/components/common/person-chip';
import { StatusBadge } from '@/components/common/status-badge';
import { MeetingCalendar } from '@/components/overview/meeting-calendar';
import { MeetingSheet } from '@/components/overview/meeting-sheet';
import { StatusChart } from '@/components/overview/status-chart';
import type { Region } from '@/data/types';
import { useI18n } from '@/i18n';
import { addDaysIso, parseDay, TODAY_ISO } from '@/lib/clock';
import { useAppState } from '@/store/store';

export const REGIONS: Region[] = ['Lyon', 'Grenoble', 'Annecy', 'Saint-Etienne'];
type MonthFilter = 'all' | '2026-12' | '2027-01';

export default function OverviewPage() {
  const s = useAppState();
  const { t, fmtDate, fmtShortDate } = useI18n();
  const [month, setMonth] = useState<MonthFilter>('all');
  const [region, setRegion] = useState<'all' | Region>('all');
  const [cursor, setCursor] = useState(new Date(2026, 11, 1));
  const [open, setOpen] = useState<string | null>(null);

  const prospects = useMemo(
    () => s.prospects.filter((p) => (month === 'all' || p.meetingDate.startsWith(month)) && (region === 'all' || p.region === region)),
    [s.prospects, month, region],
  );
  const ids = new Set(prospects.map((p) => p.id));
  const packs = s.packs.filter((p) => ids.has(p.prospectId));
  const upcoming = prospects.filter((p) => p.meetingDate >= TODAY_ISO).length;
  const configured = prospects.filter((p) => s.versions.some((v) => v.prospectId === p.id)).length;
  const approved = packs.filter((p) => p.status === 'approved').length;
  const limit = addDaysIso(TODAY_ISO, 2);
  const dueSoon = packs.filter((pk) => {
    const p = s.prospects.find((x) => x.id === pk.prospectId);
    return pk.status !== 'approved' && !!p && p.prepDue >= TODAY_ISO && p.prepDue <= limit;
  }).length;
  const next = [...prospects].filter((p) => p.meetingDate >= TODAY_ISO).sort((a, b) => a.meetingDate.localeCompare(b.meetingDate));

  const changeMonth = (m: MonthFilter) => {
    setMonth(m);
    if (m !== 'all') setCursor(parseDay(`${m}-01`));
  };

  return (
    <div>
      <PageHeader
        eyebrow={t('overview.eyebrow', { date: fmtDate(TODAY_ISO) })}
        title={t('overview.title')}
        description={t('overview.description')}
        actions={
          <>
            <Select value={month} onValueChange={(v) => changeMonth(v as MonthFilter)}>
              <SelectTrigger className="h-8 w-[220px] bg-card text-[12.5px]" data-testid="select-month"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('filter.allMonths')}</SelectItem>
                <SelectItem value="2026-12">{t('filter.dec2026')}</SelectItem>
                <SelectItem value="2027-01">{t('filter.jan2027')}</SelectItem>
              </SelectContent>
            </Select>
            <Select value={region} onValueChange={(v) => setRegion(v as 'all' | Region)}>
              <SelectTrigger className="h-8 w-[160px] bg-card text-[12.5px]" data-testid="select-region"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('filter.allRegions')}</SelectItem>
                {REGIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <KpiCard index={0} icon={CalendarClock} label={t('kpi.upcoming')} value={upcoming} hint={t('kpi.upcomingHint')} testId="kpi-upcoming" />
        <KpiCard index={1} icon={Layers} label={t('kpi.configured')} value={configured} hint={t('kpi.configuredHint')} testId="kpi-configured" />
        <KpiCard index={2} icon={CheckCircle2} label={t('kpi.approved')} value={approved} hint={t('kpi.approvedHint')} testId="kpi-approved" />
        <KpiCard index={3} icon={Timer} label={t('kpi.dueSoon')} value={dueSoon} hint={t('kpi.dueSoonHint')} testId="kpi-due-soon" />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1.65fr_1fr]">
        <Panel title={t('overview.calendar')} subtitle={t('overview.calendarSub')}>
          <MeetingCalendar cursor={cursor} setCursor={setCursor} prospects={prospects} packs={s.packs} onOpen={setOpen} />
        </Panel>
        <div className="space-y-4">
          <Panel title={t('overview.byStatus')} subtitle={t('overview.byStatusSub', { n: packs.length })}>
            <StatusChart packs={packs} />
          </Panel>
          <Panel title={t('overview.nextMeetings')} bodyClassName="p-0">
            {next.length === 0 ? (
              <div className="px-4 py-8 text-center text-[12.5px] text-muted-foreground">{t('overview.noMeetings')}</div>
            ) : (
              <ul className="divide-y divide-border/70">
                {next.map((p) => {
                  const pack = s.packs.find((x) => x.prospectId === p.id);
                  return (
                    <li key={p.id}>
                      <button type="button" onClick={() => setOpen(p.id)} data-testid={`row-next-${p.id}`} className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-muted/60">
                        <div className="w-11 shrink-0 rounded-md border border-border bg-background py-1 text-center">
                          <div className="text-[9.5px] font-semibold uppercase text-muted-foreground">{fmtShortDate(p.meetingDate).split(' ')[1]}</div>
                          <div className="text-[15px] font-semibold leading-none text-primary">{parseDay(p.meetingDate).getDate()}</div>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[12.5px] font-semibold">{p.name}</div>
                          <div className="truncate text-[11px] text-muted-foreground">{p.region} · {t(`module.${p.moduleId}.name`)}</div>
                        </div>
                        <PersonAvatar id={p.owner} />
                        {pack && <StatusBadge status={pack.status} />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>
      <MeetingSheet prospectId={open} onClose={() => setOpen(null)} />
    </div>
  );
}

import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CASH_FLOOR } from '@/data/seed';
import { formatEurM } from '@/domain/format';
import { useT } from '@/i18n';
import type { ScenarioAnalysis } from '@/domain/types';

const NAVY = 'hsl(215 50% 23%)';
const RED = 'hsl(4 62% 46%)';
const GOLD = 'hsl(43 74% 56%)';
const SLATE = 'hsl(215 18% 62%)';

interface Props {
  analysis: ScenarioAnalysis;
  base?: ScenarioAnalysis;
  downside?: ScenarioAnalysis;
  selectedWeek?: number | null;
  onSelect?: (week: number) => void;
  height?: number;
  compact?: boolean;
}

export function CashChart({ analysis, base, downside, selectedWeek, onSelect, height = 300, compact }: Props) {
  const { t, lang } = useT();
  const data = analysis.weeks.map((w, i) => ({
    week: w.week,
    selected: w.closing,
    base: base?.weeks[i].closing,
    downside: downside?.weeks[i].closing,
    below: w.belowFloor,
  }));
  const all = data.flatMap((d) => [d.selected, d.base, d.downside].filter((v): v is number => v !== undefined));
  const min = Math.min(CASH_FLOOR, ...all);
  const max = Math.max(...all);
  const lo = Math.floor((min - 150) / 250) * 250;
  const hi = Math.ceil((max + 100) / 250) * 250;

  return (
    <div style={{ height }} className="w-full select-none" data-testid="chart-closing-cash">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 10, right: compact ? 6 : 16, bottom: 0, left: compact ? -14 : 0 }}
          onClick={(e) => {
            const l = e?.activeLabel;
            if (l !== undefined && l !== null && onSelect) onSelect(Number(l));
          }}
          style={{ cursor: onSelect ? 'pointer' : 'default' }}
        >
          <CartesianGrid stroke="hsl(35 20% 88%)" strokeDasharray="2 4" vertical={false} />
          <ReferenceArea y1={lo} y2={CASH_FLOOR} fill={RED} fillOpacity={0.045} />
          {selectedWeek && <ReferenceLine x={selectedWeek} stroke={GOLD} strokeWidth={compact ? 10 : 22} strokeOpacity={0.22} />}
          <XAxis dataKey="week" tickLine={false} axisLine={{ stroke: 'hsl(35 20% 82%)' }} tick={{ fontSize: 10.5, fill: 'hsl(215 14% 42%)' }} tickFormatter={(w: number) => t('common.wk', { week: w })} interval={0} />
          <YAxis domain={[lo, hi]} tickLine={false} axisLine={false} width={compact ? 50 : 58} tick={{ fontSize: 10.5, fill: 'hsl(215 14% 42%)' }} tickFormatter={(v: number) => formatEurM(v, lang, 1).replace(/\s/g, '\u00A0')} tickCount={compact ? 4 : 6} />
          <ReferenceLine y={CASH_FLOOR} stroke={RED} strokeDasharray="5 3" strokeWidth={1.25} label={compact ? undefined : { value: t('overview.floor', { floor: formatEurM(CASH_FLOOR, lang, 1) }), position: 'insideBottomRight', fill: RED, fontSize: 10.5, fontWeight: 600 }} />
          {!compact && (
            <Tooltip
              cursor={{ stroke: 'hsl(215 30% 70%)', strokeWidth: 1 }}
              contentStyle={{ borderRadius: 6, border: '1px solid hsl(35 20% 85%)', background: 'hsl(40 50% 99%)', fontSize: 12, padding: '6px 10px' }}
              labelFormatter={(w) => t('common.weekN', { week: String(w) })}
              formatter={(v: number, name: string) => [formatEurM(v, lang), name === 'selected' ? t('overview.legendSelected') : name === 'base' ? t('overview.legendBase') : t('overview.legendDownside')]}
            />
          )}
          {downside && <Line type="monotone" dataKey="downside" stroke={SLATE} strokeWidth={1.5} strokeDasharray="4 3" dot={false} isAnimationActive={false} />}
          {base && <Line type="monotone" dataKey="base" stroke={GOLD} strokeWidth={1.75} dot={false} isAnimationActive={false} />}
          <Line
            type="monotone"
            dataKey="selected"
            stroke={NAVY}
            strokeWidth={2.25}
            animationDuration={500}
            activeDot={{ r: 5, onClick: (_: unknown, ev: unknown) => { const p = (ev as { payload?: { week: number } })?.payload; if (p && onSelect) onSelect(p.week); } }}
            dot={(props: { cx?: number; cy?: number; payload?: { below: boolean; week: number } }) => {
              const { cx, cy, payload } = props;
              if (cx === undefined || cy === undefined || !payload) return <g key={`d-${Math.random()}`} />;
              const sel = payload.week === selectedWeek;
              return (
                <circle key={`dot-${payload.week}`} cx={cx} cy={cy} r={sel ? 5 : compact ? 2.5 : 3.5} fill={payload.below ? RED : sel ? NAVY : 'hsl(40 50% 99%)'} stroke={payload.below ? RED : NAVY} strokeWidth={1.5}
                  onClick={() => onSelect?.(payload.week)} style={{ cursor: onSelect ? 'pointer' : 'default' }} data-testid={`chart-point-${payload.week}`} />
              );
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ChartLegend({ showBase, showDownside }: { showBase: boolean; showDownside: boolean }) {
  const { t, lang } = useT();
  const item = (color: string, label: string, dashed = false) => (
    <span className="inline-flex items-center gap-1.5">
      <svg width="18" height="6"><line x1="0" y1="3" x2="18" y2="3" stroke={color} strokeWidth="2" strokeDasharray={dashed ? '4 3' : undefined} /></svg>
      {label}
    </span>
  );
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-muted-foreground">
      {item(NAVY, t('overview.legendSelected'))}
      {showBase && item(GOLD, t('overview.legendBase'))}
      {showDownside && item(SLATE, t('overview.legendDownside'), true)}
      {item(RED, t('overview.floor', { floor: formatEurM(CASH_FLOOR, lang, 1) }), true)}
    </div>
  );
}

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Pack, PackStatus } from '@/data/types';
import { useI18n } from '@/i18n';

const STATUSES: PackStatus[] = ['draft', 'submitted', 'approved', 'rejected'];
const COLORS: Record<PackStatus, string> = {
  draft: 'hsl(var(--st-draft))',
  submitted: 'hsl(var(--st-submitted))',
  approved: 'hsl(var(--st-approved))',
  rejected: 'hsl(var(--st-rejected))',
};

export function StatusChart({ packs }: { packs: Pack[] }) {
  const { t } = useI18n();
  const data = STATUSES.map((s) => ({ key: s, name: t(`status.${s}`), count: packs.filter((p) => p.status === s).length }));
  return (
    <div className="h-[190px]" data-testid="chart-pack-status">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -24 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
          <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
          <Tooltip
            cursor={{ fill: 'hsl(var(--muted))' }}
            contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', fontSize: 12, background: 'hsl(var(--card))' }}
            formatter={(v: number) => [v, t('overview.packs')]}
          />
          <Bar dataKey="count" radius={[5, 5, 0, 0]} animationDuration={700}>
            {data.map((d) => (
              <Cell key={d.key} fill={COLORS[d.key]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

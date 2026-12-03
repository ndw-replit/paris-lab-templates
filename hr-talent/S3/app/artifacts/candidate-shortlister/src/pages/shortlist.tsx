import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { PageHeader, Panel } from '@/components/page-header';
import { DecisionBadge, StatusBadge } from '@/components/badges';
import { FilterSelect } from '@/components/deployment-utils';
import { useI18n } from '@/i18n/i18n';
import { personById } from '@/lib/permissions';
import { useStore } from '@/store/store';
import { proposalFigures } from '@/lib/business-rules';
export default function Proposals() {
  const { t } = useI18n();
  const { ws, plan, openProposal } = useStore();
  const [status, setStatus] = useState('all'), [location, setLocation] = useState('all');
  const rows = plan.filter((item) => (status === 'all' || ws.proposals[item.role.id].status === status) && (location === 'all' || item.role.location === location));
  return <>
    <PageHeader eyebrow={t('nav.proposals')} title={t('proposals.title')} description={t('proposals.description')} actions={<span className="border border-accent/20 bg-accent-soft px-3 py-2 text-xs font-medium text-accent">{t('proposals.queue', { n: proposalFigures(ws.proposals).submitted })}</span>} />
    <Panel title={t('nav.proposals')} subtitle={t('proposal.review')}>
      <div className="flex flex-wrap gap-4 border-b p-3">
        <FilterSelect label={t('col.status')} value={status} onChange={setStatus}>{['draft', 'submitted', 'approved', 'rejected'].map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}</FilterSelect>
        <FilterSelect label={t('col.location')} value={location} onChange={setLocation}>{[...new Set(plan.map((i) => i.role.location))].map((l) => <option key={l} value={l}>{t(`country.${l}`)}</option>)}</FilterSelect>
      </div>
      <div className="overflow-x-auto"><table className="desk-table"><thead><tr>{['id', 'role', 'location', 'decision', 'person', 'author', 'status'].map((c) => <th key={c}>{t(`col.${c}`)}</th>)}<th /></tr></thead><tbody>
        {rows.map((item) => { const proposal = ws.proposals[item.role.id]; return <tr key={item.role.id} className="cursor-pointer" onClick={() => openProposal(item.role.id)} data-testid={`proposal-${item.role.id}`}>
          <td><button className="font-mono font-semibold text-primary">{item.role.id}</button></td><td className="font-medium">{t(`job.${item.role.role}`)}</td><td>{t(`country.${item.role.location}`)}</td><td><DecisionBadge decision={item.decision} /></td><td>{item.selected?.person.name ?? t('decision.hireRequest')}</td><td>{personById(proposal.createdBy)?.name}</td><td><StatusBadge status={proposal.status} /></td><td><ArrowRight className="h-4 w-4 text-muted-foreground" /></td>
        </tr>; })}
      </tbody></table>{!rows.length && <p className="p-10 text-center text-sm text-muted-foreground">{t('common.empty')}</p>}</div>
    </Panel>
  </>;
}

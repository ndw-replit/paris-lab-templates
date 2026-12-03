import { useState } from 'react';
import { PageHeader, Panel } from '@/components/page-header';
import { FilterSelect } from '@/components/deployment-utils';
import { Input } from '@/components/ui/input';
import { TALENT } from '@/data/seed';
import { useI18n } from '@/i18n/i18n';
import { fmtDate } from '@/lib/format';
import { useStore } from '@/store/store';
export default function People() {
  const { t, lang } = useI18n();
  const { plan, openPerson } = useStore();
  const [role, setRole] = useState('all'), [country, setCountry] = useState('all'), [status, setStatus] = useState('all'), [query, setQuery] = useState('');
  const matchFor = (id: string) => plan.find((p) => p.selected?.person.id === id);
  const rows = TALENT.filter((p) => (role === 'all' || p.role === role) && (country === 'all' || p.homeCountry === country) && (status === 'all' || Boolean(matchFor(p.id)) === (status === 'matched')) && `${p.name} ${p.id}`.toLowerCase().includes(query.toLowerCase()));
  return <>
    <PageHeader eyebrow={t('nav.people')} title={t('people.title')} description={t('people.description')} />
    <Panel actions={<span className="text-xs text-muted-foreground">{t('people.count', { shown: rows.length, total: TALENT.length })}</span>} title={t('nav.people')}>
      <div className="flex flex-wrap items-center gap-3 border-b border-border p-3">
        <Input className="h-9 w-[210px] text-xs" placeholder={t('common.search')} aria-label={t('common.search')} value={query} onChange={(e) => setQuery(e.target.value)} />
        <FilterSelect label={t('col.role')} value={role} onChange={setRole}>{[...new Set(TALENT.map((p) => p.role))].map((r) => <option key={r} value={r}>{t(`job.${r}`)}</option>)}</FilterSelect>
        <FilterSelect label={t('col.home')} value={country} onChange={setCountry}>{[...new Set(TALENT.map((p) => p.homeCountry))].map((c) => <option key={c} value={c}>{t(`country.${c}`)}</option>)}</FilterSelect>
        <FilterSelect label={t('col.status')} value={status} onChange={setStatus}><option value="matched">{t('people.matchedFilter')}</option><option value="available">{t('people.available')}</option></FilterSelect>
        {(role !== 'all' || country !== 'all' || status !== 'all' || query) && <button className="text-xs text-primary" onClick={() => { setRole('all'); setCountry('all'); setStatus('all'); setQuery(''); }}>{t('common.clear')}</button>}
      </div>
      <div className="overflow-x-auto"><table className="desk-table"><thead><tr>{['person', 'role', 'level', 'home', 'availability', 'certs', 'languages', 'mobility', 'rotation', 'status'].map((c) => <th key={c}>{t(`col.${c}`)}</th>)}</tr></thead><tbody>
        {rows.map((p) => <tr key={p.id} className="cursor-pointer" onClick={() => openPerson(p.id)} data-testid={`person-${p.id}`}>
          <td className="min-w-[155px]"><button className="text-left font-medium text-primary">{p.name}</button><span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">{p.id}</span></td>
          <td title={t(`job.${p.role}`)}>{t(`jobShort.${p.role}`)}</td><td>{p.level}</td><td>{t(`country.${p.homeCountry}`)}</td>
          <td className="min-w-[175px] text-[11px]">{p.availability === 'permanent' ? t('people.permanent', { date: fmtDate(p.availableFrom, lang) }) : t('people.share', { from: fmtDate(p.availableFrom, lang), until: fmtDate(p.shareUntil!, lang) })}</td>
          <td>{p.certifications.length ? p.certifications.map((cert) => <span key={cert} title={t(`cert.${cert}`)} className="mr-1 inline-block border bg-muted px-1 text-[10px]">{cert}</span>) : '—'}</td>
          <td className="min-w-[115px] text-[11px]">{p.languages.map((l) => t(`language.${l}`)).join(', ')}</td><td className="text-[11px]">{t(`mobility.${p.mobility}`)}</td><td>{p.preferredRotation === 'Any' ? t('rotation.Any') : p.preferredRotation}</td>
          <td><span className={`inline-block whitespace-nowrap border px-2 py-1 text-[10px] ${matchFor(p.id) ? 'bg-accent-soft text-accent' : 'bg-success-soft text-success'}`}>{matchFor(p.id) ? t('people.matched', { id: matchFor(p.id)!.role.id }) : t('people.available')}</span></td>
        </tr>)}
      </tbody></table>{!rows.length && <p className="p-10 text-center text-sm text-muted-foreground">{t('common.empty')}</p>}</div>
    </Panel>
  </>;
}

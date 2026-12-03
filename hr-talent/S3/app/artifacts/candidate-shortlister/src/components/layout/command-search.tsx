import { useState } from 'react';
import { Search } from 'lucide-react';
import { useI18n } from '@/i18n/i18n';
import { TALENT } from '@/data/seed';
import { useStore } from '@/store/store';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
export function CommandSearch() {
  const { t } = useI18n();
  const { plan, openPerson, openRole } = useStore();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const needle = query.trim().toLowerCase();
  const people = TALENT.filter((p) => `${p.name} ${p.id}`.toLowerCase().includes(needle));
  const roles = plan.filter((p) => `${p.role.id} ${t(`job.${p.role.role}`)} ${t(`country.${p.role.location}`)}`.toLowerCase().includes(needle));
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild><button className="hidden w-full max-w-[275px] items-center gap-2 border border-border px-3 py-2 text-left text-[11px] text-muted-foreground md:flex" data-testid="button-search"><Search className="h-3.5 w-3.5" />{t('common.search')}</button></PopoverTrigger>
    <PopoverContent className="w-[350px] p-2">
      <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('common.search')} aria-label={t('common.search')} />
      <div className="mt-2 max-h-[350px] overflow-auto">
        {roles.map((item) => <button key={item.role.id} onClick={() => { openRole(item.role.id); setOpen(false); }} className="block w-full p-2 text-left text-xs hover:bg-muted">{item.role.id} · {t(`job.${item.role.role}`)}</button>)}
        {people.map((p) => <button key={p.id} onClick={() => { openPerson(p.id); setOpen(false); }} className="block w-full p-2 text-left text-xs hover:bg-muted">{p.id} · {p.name}</button>)}
        {!roles.length && !people.length && <p className="p-2 text-xs text-muted-foreground">{t('common.empty')}</p>}
      </div>
    </PopoverContent>
  </Popover>;
}

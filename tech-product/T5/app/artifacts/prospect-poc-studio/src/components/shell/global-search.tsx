import type { ReactNode } from 'react';
import { useMemo, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { ClipboardCheck, GitBranch, Search, Users } from 'lucide-react';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { StatusBadge } from '@/components/common/status-badge';
import { useI18n } from '@/i18n';
import { useAppState } from '@/store/store';

export function GlobalSearch() {
  const s = useAppState();
  const { t, versionLabel } = useI18n();
  const [, navigate] = useLocation();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const query = q.trim().toLowerCase();

  const results = useMemo(() => {
    if (!query) return { prospects: [], packs: [], versions: [] };
    const name = (id: string) => s.prospects.find((p) => p.id === id)?.name ?? '';
    const match = (...xs: string[]) => xs.some((x) => x.toLowerCase().includes(query));
    return {
      prospects: s.prospects.filter((p) => match(p.name, p.region, p.priority, t(`module.${p.moduleId}.name`))),
      packs: s.packs.filter((p) => match(name(p.prospectId), t(`status.${p.status}`), t('search.packWord'))),
      versions: s.versions.filter((v) => match(name(v.prospectId), versionLabel(v))).slice(0, 8),
    };
  }, [query, s, t, versionLabel]);

  const go = (href: string) => {
    navigate(href);
    setOpen(false);
    setQ('');
    inputRef.current?.blur();
  };
  const total = results.prospects.length + results.packs.length + results.versions.length;
  const prospectName = (id: string) => s.prospects.find((p) => p.id === id)?.name ?? '';

  return (
    <Popover open={open && !!query} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div className="relative w-full max-w-[380px]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => { setQ(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            placeholder={t('search.hint')}
            data-testid="input-global-search"
            className="h-8 w-full rounded-md border border-border bg-card pl-8 pr-3 text-[12.5px] outline-none transition-shadow placeholder:text-muted-foreground/70 focus:border-primary/40 focus:shadow-[0_0_0_3px_hsl(var(--primary)/0.08)]"
          />
        </div>
      </PopoverAnchor>
      <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] min-w-[380px] p-1.5" onOpenAutoFocus={(e) => e.preventDefault()}>
        {total === 0 ? (
          <div className="px-3 py-6 text-center text-[12.5px] text-muted-foreground">{t('search.none', { q })}</div>
        ) : (
          <div className="max-h-[360px] overflow-auto">
            {results.prospects.length > 0 && (
              <Group label={t('search.prospects')}>
                {results.prospects.map((p) => (
                  <Item key={p.id} onClick={() => go(`/pipeline?prospect=${p.id}`)} icon={<Users className="h-3.5 w-3.5" />} title={p.name} meta={`${p.region} · ${t(`module.${p.moduleId}.name`)}`} testId={`search-prospect-${p.id}`} />
                ))}
              </Group>
            )}
            {results.packs.length > 0 && (
              <Group label={t('search.packs')}>
                {results.packs.map((p) => (
                  <Item key={p.id} onClick={() => go(`/packs/${p.id}`)} icon={<ClipboardCheck className="h-3.5 w-3.5" />} title={prospectName(p.prospectId)} meta={<StatusBadge status={p.status} />} testId={`search-pack-${p.id}`} />
                ))}
              </Group>
            )}
            {results.versions.length > 0 && (
              <Group label={t('search.versions')}>
                {results.versions.map((v) => (
                  <Item key={v.id} onClick={() => go(`/builder?prospect=${v.prospectId}&version=${v.id}`)} icon={<GitBranch className="h-3.5 w-3.5" />} title={prospectName(v.prospectId)} meta={versionLabel(v)} testId={`search-version-${v.id}`} />
                ))}
              </Group>
            )}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="py-1">
      <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}

function Item({ onClick, icon, title, meta, testId }: { onClick: () => void; icon: ReactNode; title: string; meta: ReactNode; testId: string }) {
  return (
    <button type="button" onClick={onClick} data-testid={testId} className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-muted">
      <span className="flex h-6 w-6 items-center justify-center rounded bg-primary/[0.07] text-primary">{icon}</span>
      <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium">{title}</span>
      <span className="shrink-0 text-[11px] text-muted-foreground">{meta}</span>
    </button>
  );
}

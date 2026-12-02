import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export type SortDir = 'asc' | 'desc';

export function SortHeader<K extends string>({ label, column, sort, onSort, className }: {
  label: string;
  column: K;
  sort: { key: K; dir: SortDir };
  onSort: (k: K) => void;
  className?: string;
}) {
  const active = sort.key === column;
  const Icon = !active ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <button
      type="button"
      data-testid={`sort-${column}`}
      onClick={() => onSort(column)}
      className={cn('group inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.08em] transition-colors hover:text-foreground', active ? 'text-foreground' : 'text-muted-foreground', className)}
    >
      {label}
      <Icon className={cn('h-3 w-3 transition-opacity', active ? 'opacity-100' : 'opacity-0 group-hover:opacity-60')} />
    </button>
  );
}

export function useSortToggle<K extends string>(sort: { key: K; dir: SortDir }, setSort: (s: { key: K; dir: SortDir }) => void) {
  return (k: K) => setSort(sort.key === k ? { key: k, dir: sort.dir === 'asc' ? 'desc' : 'asc' } : { key: k, dir: 'asc' });
}

import type { Person } from '@/data/seed';
import { cn } from '@/lib/utils';

const TINT: Record<string, string> = {
  cfo: 'bg-primary text-primary-foreground',
  fpa: 'bg-accent text-accent-foreground',
  owner: 'bg-[hsl(var(--ok)/0.85)] text-primary-foreground',
  audit: 'bg-muted-foreground text-primary-foreground',
};

export function Initials({ person, size = 'sm', className }: { person?: Person; size?: 'xs' | 'sm' | 'md'; className?: string }) {
  if (!person) return null;
  const dims = size === 'xs' ? 'h-5 w-5 text-[9px]' : size === 'md' ? 'h-9 w-9 text-[12px]' : 'h-7 w-7 text-[10.5px]';
  return (
    <span className={cn('inline-grid shrink-0 place-items-center rounded-full font-semibold tracking-wide', dims, TINT[person.roleId ?? ''] ?? 'bg-secondary text-secondary-foreground border border-[hsl(var(--primary)/0.15)]', className)}>
      {person.initials}
    </span>
  );
}

export function PersonChip({ person, className }: { person?: Person; className?: string }) {
  if (!person) return <span className="text-muted-foreground">—</span>;
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1.5', className)}>
      <Initials person={person} size="xs" />
      <span className="truncate">{person.name}</span>
    </span>
  );
}

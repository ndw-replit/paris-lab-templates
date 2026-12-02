import { initials, personById } from '@/lib/people';
import type { PersonId } from '@/lib/types';
import { cn } from '@/lib/utils';

const tones: Record<PersonId, string> = {
  ines: 'bg-primary text-primary-foreground',
  camille: 'bg-accent text-accent-foreground',
  julien: 'bg-[hsl(var(--primary-soft))] text-primary',
  paul: 'bg-muted text-muted-foreground border border-border',
};
export function PersonAvatar({ id, size = 'sm' }: { id: PersonId; size?: 'xs' | 'sm' | 'md' }) {
  const p = personById(id);
  const dim = size === 'xs' ? 'h-5 w-5 text-[9px]' : size === 'sm' ? 'h-6 w-6 text-[10px]' : 'h-8 w-8 text-xs';
  return <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-semibold', dim, tones[id])}>{initials(p)}</span>;
}

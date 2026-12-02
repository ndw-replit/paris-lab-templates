import type { PersonId } from '@/data/types';
import { initials, personName } from '@/store/selectors';
import { cn } from '@/lib/utils';

const TONES: Record<PersonId, string> = {
  ines: 'bg-[#E9C46A]/30 text-[#6b5214]',
  antoine: 'bg-primary/10 text-primary',
  camille: 'bg-[#2A9D8F]/15 text-[#1f6f66]',
  paul: 'bg-muted text-muted-foreground',
};

export function PersonAvatar({ id, size = 'sm' }: { id: PersonId; size?: 'sm' | 'md' }) {
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-semibold', TONES[id], size === 'sm' ? 'h-6 w-6 text-[10px]' : 'h-8 w-8 text-[11px]')}>
      {initials(id)}
    </span>
  );
}

export function PersonChip({ id }: { id: PersonId }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <PersonAvatar id={id} />
      <span className="text-[13px]">{personName(id)}</span>
    </span>
  );
}

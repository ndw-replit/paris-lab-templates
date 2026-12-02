import { cn } from '@/lib/utils';

/** Segmented 5-step meter for the 0–100 editorial score. */
export function ScoreMeter({ score, size = 'sm' }: { score: number; size?: 'sm' | 'lg' }) {
  const filled = score / 20;
  const tone = score >= 80 ? 'bg-[hsl(var(--success))]' : score >= 60 ? 'bg-primary' : 'bg-accent';
  if (size === 'lg') {
    return (
      <div className="flex flex-col items-center">
        <span className="text-2xl font-semibold tnum" data-testid="text-score">{score}</span>
        <div className="mt-1 flex gap-0.5">{[0, 1, 2, 3, 4].map((i) => <span key={i} className={cn('h-1.5 w-3 rounded-sm', i < filled ? tone : 'bg-border')} />)}</div>
      </div>
    );
  }
  return (
    <span className="inline-flex items-center gap-2">
      <span className="w-6 text-right text-[12.5px] font-medium tnum">{score}</span>
      <span className="flex gap-px">{[0, 1, 2, 3, 4].map((i) => <span key={i} className={cn('h-2 w-1.5 rounded-[1px]', i < filled ? tone : 'bg-border')} />)}</span>
    </span>
  );
}

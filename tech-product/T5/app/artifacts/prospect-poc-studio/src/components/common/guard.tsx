import type { ReactElement } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

/** Wraps a (possibly disabled) control so its tooltip still shows on hover. */
export function Guard({
  blocked,
  reason,
  children,
}: {
  blocked: boolean;
  reason?: string;
  children: ReactElement;
}) {
  if (!blocked || !reason) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex cursor-not-allowed rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-[260px] text-xs leading-snug">{reason}</TooltipContent>
    </Tooltip>
  );
}

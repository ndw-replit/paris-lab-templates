import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useI18n } from '@/i18n/i18n';
import type { Gate } from '@/lib/permissions';

type Props = ComponentProps<typeof Button> & { gate: Gate; tooltip?: string };

/** A button that stays visible when not permitted, disabled, with a tooltip explaining why. */
export function GuardedButton({ gate, tooltip, children, disabled, ...props }: Props) {
  const { t } = useI18n();
  const btn = (
    <Button {...props} disabled={!gate.allowed || disabled}>
      {children}
    </Button>
  );
  if (gate.allowed && !tooltip) return btn;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={gate.allowed ? -1 : 0} className="inline-flex rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {btn}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-[280px] text-xs leading-snug">
        {gate.allowed ? tooltip : t(gate.reason!)}
      </TooltipContent>
    </Tooltip>
  );
}

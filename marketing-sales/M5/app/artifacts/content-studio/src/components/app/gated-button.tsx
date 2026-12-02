import { forwardRef, type ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useI18n } from '@/i18n/use-i18n';
import type { Check } from '@/lib/permissions';
import { cn } from '@/lib/utils';

interface Props extends ButtonProps { check: Check; tip?: ReactNode }

/** Action button that stays visible but disabled, with a reason, when the current role may not act. */
export const GatedButton = forwardRef<HTMLButtonElement, Props>(({ check, tip, children, className, disabled, ...rest }, ref) => {
  const { t } = useI18n();
  if (!check.allowed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={0} className="inline-flex cursor-not-allowed">
            <Button ref={ref} {...rest} disabled className={cn('pointer-events-none', className)}>
              <Lock className="h-3.5 w-3.5 opacity-70" />
              {children}
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs text-xs leading-relaxed">{check.reason ? t(check.reason) : ''}</TooltipContent>
      </Tooltip>
    );
  }
  const btn = <Button ref={ref} {...rest} disabled={disabled} className={className}>{children}</Button>;
  if (!tip) return btn;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{btn}</TooltipTrigger>
      <TooltipContent className="max-w-xs text-xs">{tip}</TooltipContent>
    </Tooltip>
  );
});
GatedButton.displayName = 'GatedButton';

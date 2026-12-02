import { forwardRef } from 'react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useI18n } from '@/i18n';
import type { Check } from '@/lib/permissions';
import { cn } from '@/lib/utils';

interface GuardedButtonProps extends ButtonProps {
  check: Check;
  wrapperClassName?: string;
}

/** A button that stays visible when the role can't act, with a tooltip saying why. */
export const GuardedButton = forwardRef<HTMLButtonElement, GuardedButtonProps>(
  ({ check, disabled, wrapperClassName, ...props }, ref) => {
    const { t } = useI18n();
    if (check.ok) return <Button ref={ref} disabled={disabled} {...props} />;
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={0} className={cn('inline-flex cursor-not-allowed rounded-md outline-none focus-visible:ring-1 focus-visible:ring-ring', wrapperClassName)}>
            <Button ref={ref} disabled {...props} />
          </span>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs text-[12px] leading-snug">{check.reason ? t(check.reason, check.params) : ''}</TooltipContent>
      </Tooltip>
    );
  },
);
GuardedButton.displayName = 'GuardedButton';

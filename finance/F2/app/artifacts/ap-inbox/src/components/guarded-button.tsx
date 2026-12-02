import { Button, type ButtonProps } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/I18nProvider';
import type { TranslationKey } from '@/i18n/translations';
import type { Check } from '@/domain/types';

export const ALLOWED: Check = { allowed: true };
export const denyWith = (reasonKey: TranslationKey): Check => ({ allowed: false, reasonKey });
/** First denied check wins. */
export function firstDenied(...checks: Check[]): Check {
  return checks.find((c) => !c.allowed) ?? ALLOWED;
}

/** Visible-but-disabled button: shows the translated reason in a tooltip when not allowed. */
export function GuardedButton({ check, children, className, ...props }: ButtonProps & { check: Check }) {
  const { t } = useI18n();
  if (check.allowed) {
    return (
      <Button className={className} {...props}>
        {children}
      </Button>
    );
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex cursor-not-allowed rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Button {...props} disabled className={cn(className, 'pointer-events-none')}>
            {children}
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-xs leading-snug">{t(check.reasonKey, check.params)}</TooltipContent>
    </Tooltip>
  );
}

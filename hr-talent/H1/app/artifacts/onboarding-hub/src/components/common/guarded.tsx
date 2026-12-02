import { cloneElement, type ReactElement } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useT } from "@/i18n";
import type { Denial } from "@/lib/permissions";

/** Keeps an action visible but disabled, with a tooltip explaining why. */
export function Guarded({ denial, children }: { denial: Denial | null; children: ReactElement<{ disabled?: boolean }> }) {
  const { t } = useT();
  if (!denial) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex cursor-not-allowed rounded-md focus:outline-none focus-visible:ring-1 focus-visible:ring-ring">
          {cloneElement(children, { disabled: true })}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-64 text-xs">{t(denial.key, denial.params)}</TooltipContent>
    </Tooltip>
  );
}

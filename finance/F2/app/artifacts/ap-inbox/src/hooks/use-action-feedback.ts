import { useCallback } from 'react';
import { toast } from '@/hooks/use-toast';
import { useI18n } from '@/i18n/I18nProvider';
import type { ActionResult } from '@/domain/types';

/**
 * Shows a toast for an action result: success message when the action worked,
 * the translated reason when it was refused. Returns the result unchanged.
 */
export function useActionFeedback() {
  const { t } = useI18n();
  return useCallback(
    <R extends ActionResult>(result: R, extraParams?: Record<string, string | number>): R => {
      if (result.ok) {
        if (result.messageKey) toast({ title: t(result.messageKey, { ...result.params, ...extraParams }) });
      } else {
        toast({ variant: 'destructive', title: t(result.reasonKey, { ...result.params, ...extraParams }) });
      }
      return result;
    },
    [t],
  );
}

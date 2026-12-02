import { useRef } from 'react';
import type { FieldKey } from '@/data/types';
import { auditConfigEdit } from '@/store/actions';

/** Audits a text field once per edit session (focus → blur), instead of per keystroke. */
export function useBlurAudit(prospectId: string, field: FieldKey) {
  const start = useRef<string | null>(null);
  return {
    onFocus: (value: string) => {
      start.current = value;
    },
    onBlur: (value: string) => {
      if (start.current !== null && start.current !== value) {
        auditConfigEdit(prospectId, { field, before: start.current, after: value, kind: 'text' });
      }
      start.current = null;
    },
  };
}

import { PERMISSION_MATRIX, type Permission } from '@/data/permissions';
import type { PersonId } from '@/data/types';
import { useI18n } from '@/i18n';
import { useAppState } from '@/store/store';

export function can(person: PersonId, perm: Permission): boolean {
  return PERMISSION_MATRIX[perm].includes(person);
}

export function usePermissions() {
  const { currentPerson } = useAppState();
  const { t } = useI18n();
  return {
    person: currentPerson,
    can: (perm: Permission) => can(currentPerson, perm),
    reason: (perm: Permission) => (currentPerson === 'paul' ? t('deny.readOnly') : t(`deny.${perm}`)),
  };
}

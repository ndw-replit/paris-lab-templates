import type { Role } from '@/store/types';

export const ROLES: Role[] = ['lead', 'agent', 'editor', 'auditor'];

export type Permission =
  | 'view_overview'
  | 'save_scenario'
  | 'lookup_records'
  | 'manage_change_requests'
  | 'send_handoffs'
  | 'download_invoices'
  | 'manage_articles'
  | 'approve_reject'
  | 'view_audit'
  | 'export_audit'
  | 'refresh_integrations'
  | 'reset_workspace';

export const PERMISSION_MATRIX: Record<Permission, Role[]> = {
  view_overview: ['lead', 'agent', 'editor', 'auditor'],
  save_scenario: ['lead', 'editor'],
  lookup_records: ['lead', 'agent', 'editor', 'auditor'],
  manage_change_requests: ['agent'],
  send_handoffs: ['agent'],
  download_invoices: ['agent', 'auditor'],
  manage_articles: ['editor'],
  approve_reject: ['lead'],
  view_audit: ['lead', 'agent', 'editor', 'auditor'],
  export_audit: ['lead', 'auditor'],
  refresh_integrations: ['lead', 'agent', 'editor'],
  reset_workspace: ['lead', 'agent', 'editor', 'auditor'],
};

export const PERMISSIONS = Object.keys(PERMISSION_MATRIX) as Permission[];

export function can(role: Role, permission: Permission): boolean {
  return PERMISSION_MATRIX[permission].includes(role);
}

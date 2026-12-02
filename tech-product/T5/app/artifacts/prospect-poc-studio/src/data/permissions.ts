import type { PersonId } from './types';

export const PERMISSIONS = [
  'view',
  'readRequirements',
  'editPreparation',
  'createPoc',
  'editConfig',
  'saveVersion',
  'maintainModules',
  'draftTalkTrack',
  'submitPack',
  'approvePack',
  'startWalkthrough',
  'refreshIntegrations',
  'exportAudit',
  'resetWorkspace',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/** Permission matrix: who may perform each action. Admin > Roles & permissions renders exactly this. */
export const PERMISSION_MATRIX: Record<Permission, PersonId[]> = {
  view: ['ines', 'antoine', 'camille', 'paul'],
  readRequirements: ['ines', 'antoine', 'camille', 'paul'],
  editPreparation: ['antoine', 'camille'],
  createPoc: ['antoine'],
  editConfig: ['antoine', 'camille'],
  saveVersion: ['antoine', 'camille'],
  maintainModules: ['camille'],
  draftTalkTrack: ['antoine', 'camille'],
  submitPack: ['antoine', 'camille'],
  approvePack: ['ines'],
  startWalkthrough: ['ines', 'antoine', 'camille', 'paul'],
  refreshIntegrations: ['ines', 'antoine', 'camille'],
  exportAudit: ['paul'],
  resetWorkspace: ['ines', 'antoine', 'camille', 'paul'],
};

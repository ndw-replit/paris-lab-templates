import { PEOPLE } from '@/data/seed';
import type { AppState, ConfigVersion, Pack, Person, PersonId, Prospect } from '@/data/types';

export function personById(id: PersonId): Person {
  return PEOPLE.find((p) => p.id === id) ?? PEOPLE[0];
}

export function personName(id: PersonId): string {
  const p = personById(id);
  return `${p.firstName} ${p.lastName}`;
}

export function initials(id: PersonId): string {
  const p = personById(id);
  return `${p.firstName[0]}${p.lastName[0]}`;
}

export function prospectById(s: AppState, id: string): Prospect | undefined {
  return s.prospects.find((p) => p.id === id);
}

export function versionsFor(s: AppState, prospectId: string): ConfigVersion[] {
  return s.versions.filter((v) => v.prospectId === prospectId).sort((a, b) => b.number - a.number);
}

export function packFor(s: AppState, prospectId: string): Pack | undefined {
  return s.packs.find((p) => p.prospectId === prospectId);
}

export function versionById(s: AppState, id: string): ConfigVersion | undefined {
  return s.versions.find((v) => v.id === id);
}

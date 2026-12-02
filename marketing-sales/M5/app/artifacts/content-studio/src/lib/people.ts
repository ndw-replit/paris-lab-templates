import { brand } from '@/config/brand';
import { people } from '@/data/seed';
import type { Person, PersonId } from './types';

export function personById(id: PersonId): Person {
  return people.find((p) => p.id === id) ?? people[0];
}
export const fullName = (p: Person) => `${p.firstName} ${p.lastName}`;
export const initials = (p: Person) => `${p.firstName[0]}${p.lastName[0]}`;
export function emailOf(p: Person): string {
  const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return `${norm(p.firstName)}.${norm(p.lastName)}@${brand.emailDomain}`;
}

import { brand } from '@/config/brand';
import type { Person } from './types';

const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z-]/g, '');
/** email = firstname.lastname@<config email domain> */
export const personEmail = (p: Person) => `${slug(p.firstName)}.${slug(p.lastName)}@${brand.emailDomain}`;

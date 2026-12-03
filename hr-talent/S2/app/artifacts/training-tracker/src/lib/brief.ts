import { cohort, requirements, jobRates, type CrewRole } from '@/data/seed';
import type { RenewalBriefInput } from '@workspace/api-client-react';
export function buildBriefInput(role: CrewRole, language: 'en' | 'fr', notes: string): RenewalBriefInput {
  return { language, people: cohort.filter((p) => p.role === role), requirements: requirements.filter((r) => r.role === role), jobRates, notes };
}

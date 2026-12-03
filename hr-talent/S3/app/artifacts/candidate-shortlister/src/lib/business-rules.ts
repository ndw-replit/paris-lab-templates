import { translations } from '../i18n/translations.ts';
import type { CandidateCheck, Lang, OpenRole, PlanItem, Proposal, Talent } from './types.ts';

const DAY = 86_400_000;
export const HIRING_COST_ASSUMPTION = 40_000;
export const SCORE_MAXIMA = { skill: 40, timing: 20, coverage: 10, certifications: 15, mobility: 5, rotation: 5, language: 5 } as const;
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY);
export const nextDay = (date: string) => new Date(Date.parse(`${date}T00:00:00Z`) + DAY).toISOString().slice(0, 10);

/** Source evidence only. No AI output or proposal status enters these rules. */
export function checkCandidate(role: OpenRole, person: Talent, matched: ReadonlyMap<string, string> = new Map()): CandidateCheck {
  const exclusions: CandidateCheck['exclusions'] = [];
  const lateDays = Math.max(0, daysBetween(role.start, person.availableFrom));
  if (person.role !== role.role) exclusions.push('role');
  if (person.level < role.level - 1) exclusions.push('level');
  if (person.mobility === 'home_based' && person.homeCountry !== role.location) exclusions.push('home_based');
  if (lateDays > 60) exclusions.push('late');
  if (person.availability === 'share' && (!person.shareUntil || daysBetween(role.start, person.shareUntil) < 30)) exclusions.push('share_window');
  if (matched.has(person.id)) exclusions.push('already_matched');
  const missingCertifications = role.certifications.filter((cert) => !person.certifications.includes(cert));
  const breakdown = {
    skill: person.level >= role.level ? 40 : person.level === role.level - 1 ? 20 : 0,
    timing: lateDays === 0 ? 20 : lateDays <= 30 ? 10 : lateDays <= 60 ? 5 : 0,
    coverage: person.availability === 'permanent' ? 10 : 5,
    certifications: Math.max(0, 15 - 5 * missingCertifications.length),
    mobility: exclusions.length === 0 ? 5 : 0,
    rotation: person.preferredRotation === 'Any' || person.preferredRotation === role.rotation ? 5 : 0,
    language: !role.language || person.languages.includes(role.language) ? 5 : 0,
  };
  return {
    person, eligible: exclusions.length === 0, exclusions, lateDays,
    matchedEarlier: matched.get(person.id), breakdown,
    score: Object.values(breakdown).reduce((a, b) => a + b, 0),
    qualified: person.level >= role.level && missingCertifications.length === 0,
    missingCertifications, levelGap: Math.max(0, role.level - person.level),
  };
}

export function rankCandidates(a: CandidateCheck, b: CandidateCheck): number {
  return b.score - a.score || a.person.availableFrom.localeCompare(b.person.availableFrom) || a.person.id.localeCompare(b.person.id);
}

/** Sequential allocation is the source of truth for every page and the AI brief. */
export function runMatching(roles: readonly OpenRole[], people: readonly Talent[]): PlanItem[] {
  const matched = new Map<string, string>();
  return [...roles].sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id)).map((role) => {
    const checks = people.map((person) => checkCandidate(role, person, matched));
    const eligible = checks.filter((check) => check.eligible).sort(rankCandidates);
    const redeploy = eligible.find((check) => check.qualified && check.person.availability === 'permanent');
    const share = eligible.find((check) => check.qualified && check.person.availability === 'share');
    const train = eligible.find((check) => !check.qualified && check.person.availability === 'permanent');
    const selected = redeploy ?? share ?? train ?? null;
    const decision = redeploy ? 'redeploy' : share ? 'share' : train ? 'train_redeploy' : 'hire';
    if (selected) matched.set(selected.person.id, role.id);
    return {
      role, selected, decision, eligible,
      excluded: checks.filter((check) => !check.eligible),
      backfillFrom: share && !redeploy && share.person.shareUntil ? nextDay(share.person.shareUntil) : null,
    };
  });
}

export function planFigures(plan: readonly PlanItem[]) {
  const count = (decision: PlanItem['decision']) => plan.filter((item) => item.decision === decision).length;
  const redeploy = count('redeploy');
  const share = count('share');
  const trainRedeploy = count('train_redeploy');
  const externalHires = count('hire');
  const hiresAvoided = redeploy + trainRedeploy;
  return {
    openRoles: plan.length, internallyFilled: redeploy + share + trainRedeploy,
    redeploy, share, trainRedeploy, externalHires, hiresAvoided,
    hiringCostAvoided: hiresAvoided * HIRING_COST_ASSUMPTION,
    hiringCostAssumption: HIRING_COST_ASSUMPTION,
  };
}

export function proposalFigures(proposals: Readonly<Record<string, Proposal>>) {
  const items = Object.values(proposals);
  return {
    draft: items.filter((item) => item.status === 'draft').length,
    submitted: items.filter((item) => item.status === 'submitted').length,
    approved: items.filter((item) => item.status === 'approved').length,
    rejected: items.filter((item) => item.status === 'rejected').length,
  };
}

/** Human-labelled, already-computed evidence; no internal field names reach AI. */
export function proposalBrief(item: PlanItem, lang: Lang): string {
  const dictionary = translations[lang] as Record<string, string>;
  const t = (key: string, variables: Record<string, string | number> = {}) => {
    let text = dictionary[key];
    for (const [name, value] of Object.entries(variables)) text = text.split(`{${name}}`).join(String(value));
    return text;
  };
  const date = (value: string) => new Date(`${value}T00:00:00Z`).toLocaleDateString(
    lang === 'fr' ? 'fr-FR' : 'en-GB',
    { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' },
  );
  const line = (label: string, value: string | number) => `${t(label)}: ${value}`;
  const selected = item.selected;
  const lines = [
    line('col.role', `${item.role.id} · ${t(`job.${item.role.role}`)}`),
    line('col.location', t(`country.${item.role.location}`)),
    line('brief.requiredLevel', t('common.level', { n: item.role.level })),
    line('brief.roleStart', date(item.role.start)),
    line('col.decision', t(`decision.${item.decision}`)),
    line('brief.requiredRotation', item.role.rotation),
    line('brief.requiredLanguage', item.role.language ? t(`language.${item.role.language}`) : t('common.none')),
    line('brief.requiredCertifications', item.role.certifications.join(', ')),
    line('brief.approval', t('brief.approvalRequired')),
  ];
  if (selected) {
    const person = selected.person;
    const maximumScore = Object.values(SCORE_MAXIMA).reduce((sum, value) => sum + value, 0);
    lines.push(
      line('col.person', person.name),
      line('col.score', `${selected.score}/${maximumScore}`),
      line('brief.scoreEvidence', (['skill', 'certifications'] as const)
        .map((key) => t('brief.scoreContribution', {
          component: t(`score.${key}`).toLocaleLowerCase(lang),
          points: selected.breakdown[key], maximum: SCORE_MAXIMA[key],
        })).join('; ')),
      line('brief.availableFrom', date(person.availableFrom)),
      line('brief.mobilityPreference', t(person.availability === 'permanent' ? 'brief.permanentMoves' : 'brief.shareMoves')),
      line('brief.heldCertifications', person.certifications.join(', ') || t('people.noCerts')),
      line('brief.missingCertifications', selected.missingCertifications.join(', ') || t('brief.noneMissing')),
      line('brief.rotationFit', t(selected.breakdown.rotation > 0 ? 'brief.rotationAligned' : 'brief.rotationDifferent', {
        preferred: person.preferredRotation === 'Any' ? t('rotation.Any') : person.preferredRotation,
        required: item.role.rotation,
      })),
      line('brief.languageFit', t(!item.role.language ? 'brief.languageUnconstrained'
        : selected.breakdown.language > 0 ? 'brief.languageRecorded' : 'brief.languageNotRecorded', {
        language: item.role.language ? t(`language.${item.role.language}`) : '',
      })),
    );
    if (selected.qualified) lines.push(line('brief.qualification', t('brief.qualified')));
    if (selected.levelGap > 0) lines.push(line('brief.beforeStart', t('brief.trainingRequired', {
      level: person.level, required: item.role.level, date: date(item.role.start),
    })));
    if (selected.missingCertifications.length) lines.push(line('brief.beforeStart', t('plan.note.cert', { certs: selected.missingCertifications.join(', ') })));
    if (selected.lateDays > 0) lines.push(line('brief.timingRisk', t('plan.note.late', { days: selected.lateDays })));
    if (person.availability === 'share' && person.shareUntil) lines.push(line('brief.shareUntil', date(person.shareUntil)));
    if (item.backfillFrom) lines.push(line('brief.backfill', date(item.backfillFrom)));
  } else {
    lines.push(t('drawer.noEligible'), t('brief.hireUnverified'), t('brief.exclusions'));
    for (const check of item.excluded.filter((candidate) => candidate.person.role === item.role.role)) {
      lines.push(`${check.person.name}: ${check.exclusions.map((reason) => t(`exclude.${reason}`, {
        country: t(`country.${check.person.homeCountry}`), days: check.lateDays, role: check.matchedEarlier ?? '',
      })).join('; ')}`);
    }
  }
  return lines.join('\n');
}

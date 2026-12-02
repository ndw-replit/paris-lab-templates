import type { CloseDraftInput, CloseDraftTask } from '@workspace/api-client-react';
import { brand } from '@/config/brand';
import { CLOSE, type Person, type Task } from '@/data/seed';
import { fmtLong } from '@/i18n/format';
import type { Lang, TKey } from '@/i18n/translations';
import { isBlocked, isLate, personName, stats } from '@/lib/close';

type T = (k: TKey, v?: Record<string, string | number>) => string;

export function toDraftTask(task: Task, t: T): CloseDraftTask {
  return {
    id: task.id,
    title: task.title,
    owner: personName(task.ownerId),
    dueDay: task.dueDay,
    status: t(`status.${task.status}` as TKey),
    late: isLate(task),
    blocked: isBlocked(task),
    note: task.blockerNote ?? null,
  };
}

export function buildDraftInput(opts: { kind: 'reminder' | 'status_note'; lang: Lang; me: Person; t: T; tasks: Task[]; task?: Task; recipientName?: string }): CloseDraftInput {
  const { kind, lang, me, t, tasks, task } = opts;
  const base: CloseDraftInput = {
    kind,
    language: lang,
    companyName: brand.companyName,
    closePeriod: 'November 2026',
    closeDay: CLOSE.currentDay,
    todayLabel: fmtLong(CLOSE.currentDay, lang),
    author: { name: me.name, title: t(`role.${me.role}` as TKey) },
    recipientName: opts.recipientName,
  };
  if (kind === 'reminder' && task) return { ...base, task: toDraftTask(task, t) };
  const s = stats(tasks);
  return {
    ...base,
    checklist: {
      totalTasks: s.total,
      doneTasks: s.done,
      completionPct: s.pct,
      lateTasks: s.late.map((x) => toDraftTask(x, t)),
      blockedTasks: s.blocked.map((x) => toDraftTask(x, t)),
      dueTodayOpenTasks: s.dueTodayOpen.map((x) => toDraftTask(x, t)),
    },
  };
}

/** Factual, computed status note text (not AI) from a filtered view. */
export function buildStatusNote(tasks: Task[], scope: string, me: Person, t: T) {
  const s = stats(tasks);
  const lines: string[] = [];
  lines.push(t('note.greeting', { name: 'Thomas' }), '');
  lines.push(t('note.intro', { day: CLOSE.currentDay, scope }));
  lines.push(t('note.completion', { done: s.done, total: s.total, pct: s.pct }));
  if (s.late.length) {
    lines.push('', t('note.lateHeader'));
    s.late.forEach((x) => lines.push(`- ${personName(x.ownerId)} – ${x.id} ${x.title} (${t('day.n', { n: x.dueDay })})`));
  } else {
    lines.push(t('note.noLate'));
  }
  if (s.blocked.length) {
    lines.push('', t('note.blockedHeader'));
    s.blocked.forEach((x) => lines.push(`- ${x.id} ${x.title} (${personName(x.ownerId)}) – ${x.blockerNote ?? ''}`));
  }
  lines.push('', t('note.dueToday', { n: s.dueTodayOpen.length }));
  lines.push('', me.name);
  return {
    subject: t('note.subject', { day: CLOSE.currentDay }),
    body: lines.join('\n'),
    linked: [...s.late, ...s.blocked].map((x) => x.id),
  };
}

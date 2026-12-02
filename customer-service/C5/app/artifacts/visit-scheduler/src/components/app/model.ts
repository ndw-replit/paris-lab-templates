import { useCallback, useMemo } from 'react';
import { useStore } from '@/domain/store';
import { eligibleTechs, gapReason, outOfAreaHolders, windowOf, type CapacityInfo, type GapReason } from '@/domain/matching';
import type { Proposal, Technician, VisitRequest, WindowKey } from '@/domain/types';
import { fmtDate, useT } from '@/i18n';
import type { TKey } from '@/i18n/translations';
import { DAY_DATES, WINDOW_HOURS } from '@/data/seed';

export interface VisitRow {
  req: VisitRequest;
  proposal: Proposal;
  gap: boolean;
  reason: GapReason | null;
  eligible: Technician[];
  outOfArea: Technician[];
  tech: Technician | undefined;
  cap: CapacityInfo | undefined;
  window: WindowKey;
}

export function useVisits(): VisitRow[] {
  const { ws, capacity } = useStore();
  return useMemo(() => {
    const techById = new Map(ws.technicians.map((t) => [t.id, t]));
    return ws.requests.map((req) => {
      const proposal = ws.proposals.find((p) => p.requestId === req.id)!;
      const eligible = eligibleTechs(req, ws.technicians);
      const reason = gapReason(req, ws.technicians);
      return {
        req,
        proposal,
        gap: !!reason,
        reason,
        eligible,
        outOfArea: outOfAreaHolders(req, ws.technicians),
        tech: proposal.technicianId ? techById.get(proposal.technicianId) : undefined,
        cap: capacity.get(proposal.id),
        window: windowOf(proposal, req),
      };
    });
  }, [ws, capacity]);
}

export function useLabels() {
  const t = useT();
  const { lang, ws } = useStore();
  const skill = useCallback((s: string) => t(`skill_${s}` as TKey), [t]);
  const skillCap = useCallback((s: string) => t(`skillcap_${s}` as TKey), [t]);
  const reasonText = useCallback(
    (row: VisitRow) => {
      if (row.reason) {
        return row.reason.kind === 'missing_skill'
          ? t('gap_missing_skill', { skill: skill(row.reason.skill) })
          : t('gap_no_area', { person: t(`person_${row.reason.skill}` as TKey), area: row.reason.area });
      }
      return t('match_reason', { skill: skillCap(row.req.skill), area: row.req.area });
    },
    [t, skill, skillCap],
  );
  const slot = useCallback((req: VisitRequest) => `${t(`day_${req.day}` as TKey)} ${t(`win_${req.window}` as TKey)}`, [t]);
  const slotLong = useCallback(
    (req: VisitRequest) =>
      `${fmtDate(lang, DAY_DATES[req.day], true)} · ${t(`win_${req.window}` as TKey)} (${WINDOW_HOURS[req.window].start}–${WINDOW_HOURS[req.window].end})`,
    [t, lang],
  );
  const proposedSlot = useCallback(
    (row: VisitRow) =>
      `${fmtDate(lang, row.proposal.proposedDate)} · ${row.proposal.proposedTime ?? `${t(`win_${row.window}` as TKey)} ${WINDOW_HOURS[row.window].start}–${WINDOW_HOURS[row.window].end}`}`,
    [t, lang],
  );
  const techName = useCallback((id: string | null | undefined) => ws.technicians.find((x) => x.id === id)?.name ?? '', [ws.technicians]);
  const personName = useCallback(
    (id: string | null | undefined) => {
      const p = ws.people.find((x) => x.id === id);
      return p ? `${p.firstName} ${p.lastName}` : '';
    },
    [ws.people],
  );
  const capText = useCallback(
    (row: VisitRow) => {
      if (row.gap && !row.tech) return t('cap_gap');
      if (row.cap?.tentative)
        return t('cap_tentative_d', {
          n: row.cap.count,
          slot: `${fmtDate(lang, row.cap.date)} ${t(`win_${row.cap.window}` as TKey)}`,
        });
      return t('cap_eligible');
    },
    [t, lang],
  );
  return { t, lang, skill, skillCap, reasonText, slot, slotLong, proposedSlot, techName, personName, capText };
}

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Avatar, Gate } from "@/components/common";
import { useI18n } from "@/i18n";
import { can } from "@/lib/permissions";
import { scoreLead } from "@/lib/scoring";
import { useStore } from "@/store";
import { useToast } from "@/hooks/use-toast";
import type { Lead, Outcome, PersonId } from "@/store/types";
import { cn } from "@/lib/utils";

export const OWNER_CANDIDATES: PersonId[] = ["julien", "camille", "ines"];
export const OUTCOMES: Outcome[] = ["not_contacted", "call_queued", "meeting_booked", "not_qualified"];

export function useScoreReason() {
  const { t, num } = useI18n();
  return (lead: Pick<Lead, "intent" | "pupils">) => {
    const s = scoreLead(lead);
    return t("score.reason", { intent: t(`intent.${lead.intent}`), ip: num(s.intent), pupils: num(lead.pupils, 0), sp: num(s.size) });
  };
}

export function OwnerSelect({ lead, compact, className }: { lead: Lead; compact?: boolean; className?: string }) {
  const { person, personById, assignOwner } = useStore();
  const { t } = useI18n();
  const { toast } = useToast();
  const perm = can(person, "assign_owner");
  const owner = personById(lead.ownerId);
  return (
    <Gate result={perm}>
      <Select
        value={lead.ownerId ?? "none"}
        disabled={!perm.ok}
        onValueChange={(val) => {
          const id = val === "none" ? null : (val as PersonId);
          assignOwner(lead.id, id);
          const p = personById(id);
          toast({ title: t("toast.ownerAssigned"), description: p ? `${lead.id} · ${p.firstName} ${p.lastName}` : `${lead.id} · ${t("common.unassigned")}` });
        }}
      >
        <SelectTrigger
          className={cn(compact ? "h-7 w-[150px] text-xs" : "h-9 w-full", "bg-card", className)}
          data-testid={`select-owner-${lead.id}`}
          onClick={(e) => e.stopPropagation()}
        >
          <SelectValue>
            <span className="flex items-center gap-2">
              <Avatar person={owner} size="xs" />
              <span className={cn(!owner && "text-muted-foreground")}>{owner ? `${owner.firstName} ${owner.lastName}` : t("common.unassigned")}</span>
            </span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent onClick={(e) => e.stopPropagation()}>
          <SelectItem value="none">{t("common.unassigned")}</SelectItem>
          {OWNER_CANDIDATES.map((id) => {
            const p = personById(id)!;
            return (
              <SelectItem key={id} value={id}>
                {p.firstName} {p.lastName}
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
    </Gate>
  );
}

export function CallDateInput({ lead, compact }: { lead: Lead; compact?: boolean }) {
  const { person, setNextCallDate } = useStore();
  const { t } = useI18n();
  const { toast } = useToast();
  const perm = can(person, "assign_owner");
  return (
    <Gate result={perm}>
      <Input
        type="date"
        min="2026-11-27"
        value={lead.nextCallDate ?? ""}
        disabled={!perm.ok}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => {
          setNextCallDate(lead.id, e.target.value || null);
          toast({ title: t("toast.callDateSet"), description: lead.id });
        }}
        className={cn("bg-card tnum", compact ? "h-7 w-[140px] text-xs" : "h-9")}
        data-testid={`input-call-date-${lead.id}`}
      />
    </Gate>
  );
}

export function OutcomeSelect({ lead }: { lead: Lead }) {
  const { person, setOutcome } = useStore();
  const { t } = useI18n();
  const { toast } = useToast();
  const perm = can(person, "update_outcome");
  return (
    <Gate result={perm}>
      <Select
        value={lead.outcome}
        disabled={!perm.ok}
        onValueChange={(o) => {
          setOutcome(lead.id, o as Outcome);
          toast({ title: t("toast.outcomeUpdated"), description: `${lead.id} · ${t(`outcome.${o as Outcome}`)}` });
        }}
      >
        <SelectTrigger className="h-9 w-full bg-card" data-testid={`select-outcome-${lead.id}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {OUTCOMES.map((o) => (
            <SelectItem key={o} value={o}>
              {t(`outcome.${o}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Gate>
  );
}

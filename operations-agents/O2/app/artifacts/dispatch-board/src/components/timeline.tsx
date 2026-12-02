import { useState, type ReactNode } from "react";
import { AlertTriangle, GripVertical, Truck } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Job, Proposal } from "@/data/seed";
import { CHECK_ORDER, JOB_MINUTES, endOf, type JobEval } from "@/lib/checks";
import { toMin } from "@/lib/clock";
import { useT, type TKey } from "@/i18n/translations";
import { CheckIcon } from "@/components/kit";

const DAY_START = 8 * 60;
const DAY_LEN = 9 * 60;
const HOURS = Array.from({ length: 10 }, (_, i) => 8 + i);

export interface LaneCard {
  job: Job;
  ev: JobEval;
  ghost?: Proposal;
  dimmed?: boolean;
}
export interface Lane {
  id: string;
  title: ReactNode;
  meta: ReactNode;
  warn?: boolean;
  droppable: boolean;
  cards: LaneCard[];
  tag?: ReactNode;
}

function layoutRows(cards: LaneCard[]) {
  const sorted = [...cards].sort((a, b) => a.job.start.localeCompare(b.job.start) || (a.ghost ? 1 : -1));
  const rowsEnd: number[] = [];
  return sorted.map((c) => {
    const s = toMin(c.job.start);
    let r = rowsEnd.findIndex((end) => end <= s);
    if (r === -1) {
      r = rowsEnd.length;
      rowsEnd.push(0);
    }
    rowsEnd[r] = s + JOB_MINUTES;
    return { ...c, row: r };
  });
}

export function TimeAxis({ labelWidth }: { labelWidth: number }) {
  return (
    <div className="sticky top-0 z-20 flex border-b border-border bg-card/95 backdrop-blur" style={{ paddingLeft: labelWidth }}>
      <div className="relative h-7 flex-1">
        {HOURS.map((h) => (
          <span
            key={h}
            className="absolute top-1/2 -translate-y-1/2 font-mono text-[10.5px] text-muted-foreground"
            style={{ left: `calc(${((h * 60 - DAY_START) / DAY_LEN) * 100}% + 4px)` }}
          >
            {String(h).padStart(2, "0")}:00
          </span>
        ))}
      </div>
    </div>
  );
}

export function Timeline({
  lanes,
  onCardClick,
  canDrag,
  dragDeniedReason,
  onDropJob,
  compact,
  labelWidth = 200,
}: {
  lanes: Lane[];
  onCardClick?: (jobId: string) => void;
  canDrag?: boolean;
  dragDeniedReason?: string;
  onDropJob?: (jobId: string, laneId: string) => void;
  compact?: boolean;
  labelWidth?: number;
}) {
  const [over, setOver] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const cardH = compact ? 40 : 52;

  return (
    <div className={compact ? "min-w-[600px]" : "min-w-[860px]"}>
      <TimeAxis labelWidth={labelWidth} />
      {lanes.map((lane, li) => {
        const cards = layoutRows(lane.cards);
        const rows = Math.max(1, ...cards.map((c) => c.row + 1));
        const isOver = over === lane.id && !!dragging;
        return (
          <motion.div
            key={lane.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: li * 0.035, duration: 0.3 }}
            className={cn("flex border-b border-border/70 last:border-b-0", lane.warn && "bg-fail/[0.03]")}
            data-testid={`lane-${lane.id}`}
          >
            <div className="sticky left-0 z-10 flex shrink-0 flex-col justify-center gap-0.5 border-r border-border/70 bg-card px-3 py-2" style={{ width: labelWidth }}>
              <div className="flex items-center gap-2 text-[13px] font-semibold text-primary">{lane.title}</div>
              <div className="text-[11px] leading-snug text-muted-foreground">{lane.meta}</div>
              {lane.tag}
            </div>
            <div
              className={cn("board-grid relative flex-1 transition-colors", isOver && lane.droppable && "bg-accent/15 outline outline-2 -outline-offset-2 outline-accent")}
              style={{ height: rows * (cardH + 6) + 10 }}
              onDragOver={(e) => {
                if (!lane.droppable || !onDropJob) return;
                e.preventDefault();
                setOver(lane.id);
              }}
              onDragLeave={() => setOver((o) => (o === lane.id ? null : o))}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain");
                setOver(null);
                setDragging(null);
                if (id && lane.droppable) onDropJob?.(id, lane.id);
              }}
            >
              {cards.map((c) => (
                <JobCard
                  key={`${c.job.id}-${c.ghost?.id ?? "a"}`}
                  card={c}
                  top={5 + c.row * (cardH + 6)}
                  height={cardH}
                  compact={compact}
                  canDrag={!!canDrag && !c.ghost && !!onDropJob}
                  dragDeniedReason={!c.ghost && onDropJob ? dragDeniedReason : undefined}
                  onClick={() => onCardClick?.(c.job.id)}
                  onDragStart={() => setDragging(c.job.id)}
                  onDragEnd={() => {
                    setDragging(null);
                    setOver(null);
                  }}
                />
              ))}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

function JobCard({
  card,
  top,
  height,
  compact,
  canDrag,
  dragDeniedReason,
  onClick,
  onDragStart,
  onDragEnd,
}: {
  card: LaneCard & { row: number };
  top: number;
  height: number;
  compact?: boolean;
  canDrag: boolean;
  dragDeniedReason?: string;
  onClick: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
}) {
  const t = useT();
  const { job, ev, ghost } = card;
  const left = ((toMin(job.start) - DAY_START) / DAY_LEN) * 100;
  const width = (JOB_MINUTES / DAY_LEN) * 100;
  const conflict = ev.conflict;
  const el = (
    <div
      role="button"
      tabIndex={0}
      data-testid={ghost ? `card-ghost-${job.id}-${ghost.id}` : `card-job-${job.id}`}
      draggable={canDrag}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", job.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      onClick={onClick}
      onKeyDown={(e) => e.key === "Enter" && onClick()}
      className={cn(
        "group absolute overflow-hidden rounded-md border px-2 py-1 text-left transition-[transform,box-shadow,opacity] duration-150 hover:-translate-y-px hover:shadow-md focus-visible:outline-2 focus-visible:outline-primary",
        ghost
          ? "ghost-stripes border-2 border-dashed bg-card/80"
          : conflict
            ? "border-fail/60 bg-[hsl(4_80%_97%)] shadow-[inset_3px_0_0_hsl(var(--fail))]"
            : "border-primary/15 bg-card shadow-[inset_3px_0_0_hsl(var(--primary))]",
        ghost && (conflict ? "border-fail/70" : "border-pass/70"),
        canDrag ? "cursor-grab active:cursor-grabbing" : dragDeniedReason ? "cursor-not-allowed" : "cursor-pointer",
        card.dimmed && "opacity-30",
      )}
      style={{ left: `calc(${left}% + 2px)`, width: `calc(${width}% - 4px)`, top, height }}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="flex shrink-0 items-center gap-0.5 whitespace-nowrap font-mono text-[11px] font-semibold text-primary">
          {canDrag && <GripVertical className="-ml-1 size-3 text-muted-foreground/60 opacity-0 transition-opacity group-hover:opacity-100" />}
          {job.id}
        </span>
        {ghost ? (
          <span className="flex gap-0.5">
            {CHECK_ORDER.map((k) => (
              <CheckIcon key={k} status={ev.checks[k].status} className="size-3" />
            ))}
          </span>
        ) : conflict ? (
          <span className="inline-flex min-w-0 items-center gap-0.5 rounded bg-fail px-1 text-[9.5px] font-bold uppercase text-white">
            <AlertTriangle className="size-2.5 shrink-0" />
            {!compact && <span className="truncate">{ev.reason && t(`check.${ev.reason}` as TKey)}</span>}
          </span>
        ) : (
          <span className="font-mono text-[10px] text-muted-foreground">{job.start}</span>
        )}
      </div>
      {!compact && (
        <div className="truncate text-[11px] text-muted-foreground">
          {ghost ? t("board.ghostOf", { id: ghost.id }) : job.site}
        </div>
      )}
      {compact && ghost && <div className="truncate text-[10px] text-muted-foreground">{ghost.id}</div>}
      {compact && !ghost && conflict && ev.reason && <div className="truncate text-[10px] font-semibold text-fail">{t(`check.${ev.reason}` as TKey)}</div>}
    </div>
  );
  const tip = (
    <div className="space-y-1 text-xs">
      <div className="font-semibold">
        {job.id} · {job.start}–{endOf(job.start)}
      </div>
      <div>{job.site}</div>
      {ev.conflict && ev.reason && <div className="text-fail">{t(`reason.${ev.reason}` as TKey)}</div>}
      {dragDeniedReason && <div className="opacity-80">{dragDeniedReason}</div>}
      {card.job.vehicleId && (
        <div className="flex items-center gap-1">
          <Truck className="size-3" />
          {card.job.vehicleId}
        </div>
      )}
    </div>
  );
  return (
    <Tooltip delayDuration={350}>
      <TooltipTrigger asChild>{el}</TooltipTrigger>
      <TooltipContent className="max-w-[240px]">{tip}</TooltipContent>
    </Tooltip>
  );
}

import { useState } from "react";
import { Info } from "lucide-react";
import { START_DATES } from "@/data/seed";
import { useT } from "@/i18n";
import { PageHeader } from "@/components/common/layout-bits";
import { WeekGrid, type Staged } from "@/components/planner/week-grid";
import { ApprovalQueue } from "@/components/planner/approval-queue";

export default function Planner() {
  const { t } = useT();
  const [staged, setStaged] = useState<Staged>({});
  return (
    <div className="space-y-4">
      <PageHeader title={t("pn_title")} subtitle={t("pn_subtitle")} />
      <div className="flex items-start gap-2 rounded-lg border border-primary/15 bg-primary-soft/60 px-3 py-2 text-xs text-foreground/80"><Info className="size-3.5 mt-0.5 text-primary" />{t("pn_dragHint")}</div>
      {START_DATES.map((d) => <WeekGrid key={d} startDate={d} staged={staged} setStaged={setStaged} />)}
      <ApprovalQueue />
    </div>
  );
}

import { CalendarDays, MapPin, UserRound } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useT } from "@/i18n";
import { useWorkspace } from "@/state/store";
import { useStarterDrawer, type DrawerTab } from "@/lib/nav";
import { daysUntil, gapsOf, hireById, progressOf } from "@/lib/derive";
import { GapChip, ProgressMini, StatusBadge } from "@/components/common/badges";
import { EmptyState, PersonAvatar } from "@/components/common/layout-bits";
import { ChecklistTab } from "./checklist-tab";
import { HandbookTab } from "./handbook-tab";
import { PlanTab } from "./plan-tab";

export function StarterDrawer() {
  const { t, fmt, tv } = useT();
  const { data } = useWorkspace();
  const { hire: hireId, tab, close, setTab } = useStarterDrawer();
  const hire = hireId ? hireById(hireId) : undefined;
  const plan = hireId ? data.plans[hireId] : undefined;
  const d = hire ? daysUntil(hire.startDate) : 0;
  const g = hire ? gapsOf(hire) : { buddy: false, safety: false };

  return (
    <Sheet open={!!hireId} onOpenChange={(o) => { if (!o) close(); }}>
      <SheetContent side="right" className="w-full sm:max-w-[780px] p-0 flex flex-col gap-0 bg-background" data-testid="drawer-starter">
        {!hire || !plan ? (
          <div className="p-8"><SheetTitle className="sr-only">{t("dr_notFound")}</SheetTitle><EmptyState icon={UserRound} title={t("dr_notFound")} /></div>
        ) : (
          <>
            <div className="relative px-6 pt-6 pb-4 border-b bg-card overflow-hidden">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-primary to-accent" />
              <div className="flex items-start gap-4">
                <PersonAvatar name={hire.name} size="lg" tone="accent" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <SheetTitle className="text-lg font-semibold tracking-tight" data-testid="text-drawer-name">{hire.name}</SheetTitle>
                    <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">{hire.id}</span>
                    <StatusBadge status={plan.status} />
                  </div>
                  <SheetDescription className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
                    <span>{tv(hire.role)}</span>
                    <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{hire.site}</span>
                    <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" />{fmt(hire.startDate, "day")} · {d === 0 ? t("startsToday") : d === 1 ? t("dayUntil") : t("daysUntil", { n: d })}</span>
                  </SheetDescription>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {g.buddy && <GapChip kind="buddy" />}
                    {g.safety && <GapChip kind="safety" />}
                    {!g.buddy && !g.safety && <GapChip kind="none" />}
                    <span className="mx-1 h-4 w-px bg-border" />
                    <ProgressMini value={progressOf(plan)} />
                  </div>
                </div>
              </div>
            </div>
            <Tabs value={tab} onValueChange={(v) => setTab(v as DrawerTab)} className="flex-1 min-h-0 flex flex-col">
              <TabsList className="mx-6 mt-3 self-start">
                <TabsTrigger value="checklist" data-testid="tab-checklist">{t("dr_tabChecklist")}</TabsTrigger>
                <TabsTrigger value="handbook" data-testid="tab-handbook">{t("dr_tabHandbook")}</TabsTrigger>
                <TabsTrigger value="plan" data-testid="tab-plan">{t("dr_tabPlan")}</TabsTrigger>
              </TabsList>
              <div className="flex-1 overflow-y-auto scrollbar-thin px-6 py-4">
                <TabsContent value="checklist" className="mt-0"><ChecklistTab hire={hire} plan={plan} /></TabsContent>
                <TabsContent value="handbook" className="mt-0"><HandbookTab hire={hire} plan={plan} /></TabsContent>
                <TabsContent value="plan" className="mt-0"><PlanTab hire={hire} plan={plan} /></TabsContent>
              </div>
            </Tabs>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

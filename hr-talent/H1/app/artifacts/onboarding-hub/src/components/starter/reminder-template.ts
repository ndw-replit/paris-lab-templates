import { useT } from "@/i18n";
import { gapsOf } from "@/lib/derive";
import { useWorkspace } from "@/state/store";
import type { HireRecord } from "@/state/types";

/** Translated, non-AI manager reminder template. */
export function useReminderTemplate() {
  const { t, fmt, tv } = useT();
  const { data } = useWorkspace();
  return (hire: HireRecord, sender: string) => {
    const g = gapsOf(hire);
    const lines = [g.buddy ? t("tpl_gapBuddy") : null, g.safety ? t("tpl_gapSafety") : null].filter(Boolean) as string[];
    const date = fmt(hire.startDate, "long");
    return {
      subject: t("tpl_subject", { name: hire.name, date: fmt(hire.startDate, "day") }),
      body: t("tpl_body", {
        manager: hire.manager.split(" ")[0], name: hire.name, role: tv(hire.role), site: hire.site, date,
        gaps: (lines.length ? lines : [t("tpl_noGap")]).join("\n"), due: fmt(data.plans[hire.id]?.dueDate, "long"), sender,
      }),
    };
  };
}

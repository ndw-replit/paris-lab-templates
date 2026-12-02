import { Link } from "wouter";
import { Compass } from "lucide-react";
import { EmptyState, Panel } from "@/components/kit";
import { useI18n } from "@/i18n";

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="mx-auto mt-10 max-w-xl">
      <Panel><EmptyState icon={Compass} title={t("nf.title")} body={t("nf.body")}
        action={<Link href="/" data-testid="link-home" className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-[13px] font-medium text-primary-foreground">{t("nf.back")}</Link>} /></Panel>
    </div>
  );
}

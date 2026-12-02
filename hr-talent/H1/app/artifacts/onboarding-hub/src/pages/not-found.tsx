import { Link } from "wouter";
import { Compass } from "lucide-react";
import { useT } from "@/i18n";
import { EmptyState, Panel } from "@/components/common/layout-bits";

export default function NotFound() {
  const { t } = useT();
  return (
    <Panel className="mt-10 max-w-xl mx-auto">
      <EmptyState icon={Compass} title={t("nf_title")} body={t("nf_body")}
        action={<Link href="/" className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground" data-testid="link-back-home">{t("nf_back")}</Link>} />
    </Panel>
  );
}

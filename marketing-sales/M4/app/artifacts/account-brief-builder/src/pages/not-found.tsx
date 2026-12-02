import { Link } from "wouter";
import { Compass } from "lucide-react";
import { useI18n } from "@/i18n/i18n";
import { brand } from "@/config/brand";

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="rise flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="relative mb-5">
        <div className="absolute inset-0 -m-4 rounded-full border border-dashed border-accent" />
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-accent">
          <Compass className="h-6 w-6" strokeWidth={1.5} />
        </div>
      </div>
      <div className="label-caps">404 · {brand.companyName}</div>
      <h1 className="mt-2 text-[22px] font-semibold tracking-tight">{t("notFound.title")}</h1>
      <p className="mt-1 max-w-md text-[13px] text-muted-foreground">{t("notFound.body")}</p>
      <Link href="/" className="mt-5 inline-flex h-9 items-center rounded-md bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary/90" data-testid="link-home">
        {t("notFound.back")}
      </Link>
    </div>
  );
}

import { Link } from "wouter";
import { Compass } from "lucide-react";
import { useT } from "@/i18n/translations";

export default function NotFound() {
  const t = useT();
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-3 text-center rise">
      <div className="font-mono text-[64px] font-semibold leading-none text-primary/15">404</div>
      <Compass className="size-6 text-accent-foreground" />
      <h1 className="text-xl font-semibold text-primary">{t("nf.title")}</h1>
      <p className="max-w-sm text-[13px] text-muted-foreground">{t("nf.body")}</p>
      <Link href="/" className="mt-2 rounded-md bg-primary px-4 py-2 text-[13px] font-medium text-primary-foreground" data-testid="link-home">
        {t("nf.back")}
      </Link>
    </div>
  );
}

import { Link } from "wouter";
import { Compass } from "lucide-react";
import { useI18n } from "@/i18n";

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="max-w-md text-center fade-up">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-primary text-primary-foreground"><Compass className="h-6 w-6" /></div>
        <div className="font-mono text-[12px] tracking-widest text-muted-foreground">404</div>
        <h1 className="mt-1 text-[22px] font-semibold">{t("nf.title")}</h1>
        <p className="mt-1 text-[13px] text-muted-foreground">{t("nf.body")}</p>
        <Link href="/" className="mt-5 inline-flex h-9 items-center rounded-md bg-primary px-4 text-[13px] font-medium text-primary-foreground" data-testid="link-home">{t("nf.back")}</Link>
      </div>
    </div>
  );
}

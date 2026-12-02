import { Link } from "wouter";
import { Compass } from "lucide-react";
import { useT } from "@/i18n/context";
import { brand } from "@/config/brand";

export default function NotFound() {
  const { t } = useT();
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="max-w-md text-center">
        <div className="relative mx-auto mb-6 h-24 w-24">
          <div className="absolute inset-0 rounded-full border-[10px] border-accent/40" />
          <div className="absolute inset-4 flex items-center justify-center rounded-full bg-primary text-primary-foreground"><Compass className="h-7 w-7" /></div>
        </div>
        <p className="id-mono text-muted-foreground">404 · {brand.shortName}</p>
        <h1 className="mt-2 text-[22px] font-semibold tracking-tight" data-testid="text-not-found">{t("notFound.title")}</h1>
        <p className="mt-2 text-[13.5px] text-muted-foreground">{t("notFound.body")}</p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/" className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary/90" data-testid="link-home">{t("notFound.home")}</Link>
          <Link href="/requests" className="inline-flex h-9 items-center rounded-md border border-border bg-card px-4 text-[13px] font-medium hover:bg-muted" data-testid="link-desk">{t("notFound.desk")}</Link>
        </div>
      </div>
    </div>
  );
}

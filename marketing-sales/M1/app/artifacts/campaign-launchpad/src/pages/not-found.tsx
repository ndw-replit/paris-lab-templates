import { Link } from "wouter";
import { brand } from "@/config/brand";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Compass } from "lucide-react";

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="rise relative max-w-md text-center">
        <div className="grid-faint absolute -inset-16 -z-10 opacity-60 [mask-image:radial-gradient(circle,black,transparent_70%)]" />
        <span className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">{brand.logoInitials}</span>
        <p className="font-mono text-xs tracking-[0.2em] text-muted-foreground">404</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{t("notFound.title")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("notFound.body", { app: brand.appName })}</p>
        <Button asChild className="mt-6">
          <Link href="/" data-testid="link-home"><Compass /> {t("notFound.back")}</Link>
        </Button>
      </div>
    </div>
  );
}

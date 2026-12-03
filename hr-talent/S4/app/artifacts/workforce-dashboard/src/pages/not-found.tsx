import { Link } from "wouter";
import { Compass } from "lucide-react";
import { useT } from "@/i18n/i18n";

export default function NotFound() {
  const { t } = useT();
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="text-center">
        <div className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-primary-soft text-primary"><Compass className="size-6" /></div>
        <h1 className="text-xl font-semibold">{t.errors.notFound}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.errors.notFoundBody}</p>
        <Link href="/" className="mt-4 inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground" data-testid="link-home">{t.errors.back}</Link>
      </div>
    </div>
  );
}

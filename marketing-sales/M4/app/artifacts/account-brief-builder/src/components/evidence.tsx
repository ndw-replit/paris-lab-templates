import { createContext, useContext, useState, type ReactNode } from "react";
import { FileText, Mail, ScrollText, Activity, Landmark, Briefcase, StickyNote, Lock, Pencil, SearchX, type LucideIcon } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useI18n } from "@/i18n/i18n";
import { useWorkspace } from "@/store/workspace";
import { personName } from "@/lib/domain";
import { GuardedButton, Pill, usePerm } from "./shared";
import type { EvidenceKind } from "@/data/types";
import { cn } from "@/lib/utils";

export const KIND_ICON: Record<EvidenceKind, LucideIcon> = {
  meeting_note: FileText,
  clause: ScrollText,
  email: Mail,
  activity: Activity,
  finance: Landmark,
  deal: Briefcase,
  internal_note: StickyNote,
};

const Ctx = createContext<{ open: (id: string) => void } | null>(null);

export function EvidenceProvider({ children }: { children: ReactNode }) {
  const [id, setId] = useState<string | null>(null);
  return (
    <Ctx.Provider value={{ open: setId }}>
      {children}
      <EvidenceSheet id={id} onClose={() => setId(null)} />
    </Ctx.Provider>
  );
}

export function useEvidence() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useEvidence outside provider");
  return c;
}

function EvidenceSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { ws, actions } = useWorkspace();
  const { t, tx, fmtDate, fmtDateTime } = useI18n();
  const perm = usePerm();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const e = id ? ws.evidence.find((x) => x.id === id) : undefined;
  const Icon = e ? KIND_ICON[e.kind] : SearchX;
  const p = e && !e.locked ? perm("evidence.editNote", { noteArea: e.area }) : null;
  return (
    <Sheet
      open={!!id}
      onOpenChange={(o) => {
        if (!o) {
          setEditing(false);
          onClose();
        }
      }}
    >
      <SheetContent className="w-full overflow-y-auto border-l border-border bg-card sm:max-w-[520px]" data-testid="drawer-evidence">
        <SheetHeader className="space-y-1 text-left">
          <div className="label-caps">{t("evidence.title")}</div>
          <SheetTitle className="flex items-start gap-2.5 text-[17px] font-semibold leading-snug">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/[0.07] text-primary">
              <Icon className="h-4 w-4" />
            </span>
            {e ? e.title : t("common.unavailable")}
          </SheetTitle>
          <SheetDescription className="sr-only">{e?.sourceDoc ?? ""}</SheetDescription>
        </SheetHeader>
        {!e ? (
          <div className="mt-6 rounded-md border border-dashed border-border bg-muted/40 p-4 text-[13px] text-muted-foreground">
            <span className="font-mono text-[12px] text-foreground">{id}</span>
            <p className="mt-1">{t("evidence.missing")}</p>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-md border border-border bg-background/60 p-3 text-[12.5px]">
              <div>
                <dt className="label-caps">{t("evidence.system")}</dt>
                <dd className="mt-0.5 font-medium">{e.system === "Internal" ? tx("kind.internal_note") : e.system}</dd>
              </div>
              <div>
                <dt className="label-caps">{t("evidence.document")}</dt>
                <dd className="mt-0.5 font-medium">{e.sourceDoc}</dd>
              </div>
              <div>
                <dt className="label-caps">{t("evidence.date")}</dt>
                <dd className="mt-0.5 tnum">{e.date.includes("T") ? fmtDateTime(e.date) : fmtDate(e.date, "long")}</dd>
              </div>
              <div>
                <dt className="label-caps">{t("evidence.citedIn")}</dt>
                <dd className="mt-0.5 font-mono text-[11.5px]">{e.id}</dd>
              </div>
              {e.from && (
                <div className="col-span-2">
                  <dt className="label-caps">{t("common.from")}</dt>
                  <dd className="mt-0.5">{e.from}</dd>
                </div>
              )}
              {e.to && (
                <div className="col-span-2">
                  <dt className="label-caps">{t("common.to")}</dt>
                  <dd className="mt-0.5">{e.to}</dd>
                </div>
              )}
              {e.authorId && (
                <div className="col-span-2">
                  <dd className="text-muted-foreground">{t("accounts.author", { name: personName(ws, e.authorId) })}</dd>
                </div>
              )}
            </dl>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="label-caps">{t("evidence.fullText")}</span>
                <Pill t="navy">{tx(`kind.${e.kind}`)}</Pill>
              </div>
              {editing ? (
                <div className="space-y-2">
                  <Textarea value={draft} onChange={(ev) => setDraft(ev.target.value)} rows={7} data-testid="input-evidence-note" />
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                      {t("common.cancel")}
                    </Button>
                    <Button
                      size="sm"
                      disabled={!draft.trim()}
                      data-testid="button-save-evidence-note"
                      onClick={() => {
                        actions.editNote(e.id, draft.trim());
                        setEditing(false);
                        toast({ title: t("accounts.noteUpdated") });
                      }}
                    >
                      {t("common.save")}
                    </Button>
                  </div>
                </div>
              ) : (
                <blockquote className={cn("whitespace-pre-wrap rounded-md border-l-2 border-accent bg-background px-4 py-3 text-[13.5px] leading-relaxed text-foreground")}>{e.text}</blockquote>
              )}
              {e.obligation && (
                <div className="mt-3 text-[12.5px]">
                  <span className="label-caps">{t("accounts.contract.obligation")}</span>
                  <p className="mt-0.5">{e.obligation}</p>
                </div>
              )}
            </div>
            {e.locked ? (
              <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
                <Lock className="h-3.5 w-3.5" />
                {e.kind === "clause" || e.kind === "finance" ? t("reason.imported") : t("evidence.readOnly")}
              </div>
            ) : (
              !editing &&
              p && (
                <GuardedButton
                  perm={p}
                  variant="outline"
                  size="sm"
                  data-testid="button-edit-evidence-note"
                  onClick={() => {
                    setDraft(e.text);
                    setEditing(true);
                  }}
                >
                  <Pencil /> {t("evidence.editNote")}
                </GuardedButton>
              )
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

export function EvidenceChip({ id, onRemove }: { id: string; onRemove?: () => void }) {
  const { ws } = useWorkspace();
  const { open } = useEvidence();
  const e = ws.evidence.find((x) => x.id === id);
  const Icon = e ? KIND_ICON[e.kind] : SearchX;
  return (
    <span className="group inline-flex items-center overflow-hidden rounded border border-primary/15 bg-primary/[0.04] text-[10.5px] text-primary transition-colors hover:border-primary/40">
      <button type="button" onClick={() => open(id)} className="inline-flex items-center gap-1 px-1.5 py-[1px] font-mono" data-testid={`chip-evidence-${id}`}>
        <Icon className="h-3 w-3 opacity-70" />
        {id}
      </button>
      {onRemove && (
        <button type="button" onClick={onRemove} className="border-l border-primary/15 px-1 opacity-50 hover:bg-primary/10 hover:opacity-100" aria-label="remove" data-testid={`button-remove-evidence-${id}`}>
          ×
        </button>
      )}
    </span>
  );
}

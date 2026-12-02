import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation, useSearch } from "wouter";
import {
  Sparkles,
  Save,
  Send,
  ShieldCheck,
  Download,
  Printer,
  Plus,
  Trash2,
  Paperclip,
  Flag,
  FlagOff,
  AlertTriangle,
  CheckCircle2,
  Lock,
  History,
  FileSignature,
  RotateCcw,
  XCircle,
  ChevronDown,
  CalendarDays,
  ExternalLink,
} from "lucide-react";
import { useDraftAccountBrief } from "@workspace/api-client-react";
import type { BriefDraftInput, BriefDraft } from "@workspace/api-client-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { AutoTextarea } from "@/components/auto-textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { brand } from "@/config/brand";
import { useI18n } from "@/i18n/i18n";
import { useWorkspace } from "@/store/workspace";
import { TODAY } from "@/data/seed";
import { briefForMeeting, citedIds, emptyContent, latestVersion, personName, pointCount, POINT_SECTIONS, uid, unresolvedCount } from "@/lib/domain";
import { buildBriefHtml, downloadFile, openPrintView } from "@/lib/export-brief";
import { BriefStatusBadge, EmptyState, GuardedButton, Panel, Pill, usePerm } from "@/components/shared";
import { EvidenceChip, KIND_ICON, useEvidence } from "@/components/evidence";
import type { BriefContent, BriefPoint, BriefStakeholderEntry, BriefVersion, EvidenceItem, PointSection, SectionCode } from "@/data/types";
import { cn } from "@/lib/utils";

const SECTION_ORDER: SectionCode[] = ["stakeholders", "stakeholderQuestions", ...POINT_SECTIONS];

function changedSections(a: BriefContent, b: BriefContent): SectionCode[] {
  const out: SectionCode[] = [];
  const shCore = (c: BriefContent) => JSON.stringify(c.stakeholders.map((s) => [s.name, s.role, s.priority, s.evidenceIds]));
  const shQ = (c: BriefContent) => JSON.stringify(c.stakeholders.map((s) => s.questions));
  if (shCore(a) !== shCore(b)) out.push("stakeholders");
  if (shQ(a) !== shQ(b)) out.push("stakeholderQuestions");
  POINT_SECTIONS.forEach((s) => JSON.stringify(a[s]) !== JSON.stringify(b[s]) && out.push(s));
  return out;
}

function fromDraft(d: BriefDraft): BriefContent {
  const pts = (arr: BriefDraft["priorities"]): BriefPoint[] => (arr ?? []).map((p) => ({ id: uid("pt"), text: p.text, evidenceIds: p.evidenceIds ?? [], unresolved: !!p.unresolved || (p.evidenceIds ?? []).length === 0 }));
  return {
    stakeholders: (d.stakeholders ?? []).map((s) => {
      const q = [...(s.questions ?? [])];
      while (q.length < 3) q.push("");
      return { id: uid("bs"), name: s.name, role: s.role, priority: s.priority, questions: [q[0], q[1], q[2]] as [string, string, string], evidenceIds: s.evidenceIds ?? [] };
    }),
    priorities: pts(d.priorities),
    competitorPosition: pts(d.competitorPosition),
    risks: pts(d.risks),
    talkingPoints: pts(d.talkingPoints),
    questions: pts(d.questions),
  };
}

export default function Briefs() {
  const search = useSearch();
  const [, navigate] = useLocation();
  const { ws, me, actions } = useWorkspace();
  const i18n = useI18n();
  const { t, tx, fmtDate, fmtDateTime, fmtMoney, lang } = i18n;
  const perm = usePerm();
  const { toast } = useToast();
  const draftMut = useDraftAccountBrief();

  const params = new URLSearchParams(search);
  const qMeeting = params.get("meeting");
  const qAccount = params.get("account");
  const meeting = ws.meetings.find((m) => m.id === qMeeting) ?? null;
  const accountId = meeting?.accountId ?? qAccount ?? "";
  const account = ws.accounts.find((a) => a.id === accountId);
  const accountMeetings = ws.meetings.filter((m) => m.accountId === accountId).sort((a, b) => b.date.localeCompare(a.date));
  const brief = meeting ? briefForMeeting(ws, meeting.id) : undefined;
  const latest = latestVersion(brief);
  const [viewVersion, setViewVersion] = useState<number | null>(null);
  const viewing: BriefVersion | undefined = viewVersion ? brief?.versions.find((v) => v.version === viewVersion) : latest;
  const isLatestView = !viewing || viewing.version === latest?.version;

  const [working, setWorking] = useState<BriefContent | null>(null);
  const [isAi, setIsAi] = useState(false);
  const [aiMeta, setAiMeta] = useState<{ model: string; at: string } | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const baseRef = useRef<BriefContent | null>(null);
  const initKey = `${meeting?.id}:${latest?.version}:${latest?.status}:${latest?.lastEditedAt}`;
  const lastInit = useRef<string>("");

  useEffect(() => {
    if (lastInit.current === initKey) return;
    lastInit.current = initKey;
    const base = latest ? (JSON.parse(JSON.stringify(latest.content)) as BriefContent) : null;
    baseRef.current = base;
    setWorking(base ? (JSON.parse(JSON.stringify(base)) as BriefContent) : null);
    setIsAi(false);
    setAiMeta(null);
    setViewVersion(null);
    draftMut.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initKey]);

  const base = baseRef.current ?? emptyContent();
  const dirtySections = working ? changedSections(base, working) : [];
  const dirty = isAi || dirtySections.length > 0 || (!latest && !!working);

  const accountEvidence = useMemo(() => ws.evidence.filter((e) => e.accountId === accountId), [ws.evidence, accountId]);

  // --- permissions
  const editableState = isLatestView && (!latest || latest.status !== "submitted");
  const sectionPerm = (s: SectionCode) => perm("brief.edit", { section: s });
  const anyEditable = SECTION_ORDER.some((s) => sectionPerm(s).allowed);
  const aiPerm = perm("brief.aiDraft", { preparerId: meeting?.preparerId });
  const submitPerm = perm("brief.submit", { preparerId: meeting?.preparerId });
  const approvedVersion = brief ? [...brief.versions].reverse().find((v) => v.status === "approved") : undefined;
  const exportPerm = perm("brief.export");

  const selectAccount = (id: string) => {
    const ms = ws.meetings.filter((m) => m.accountId === id).sort((a, b) => a.date.localeCompare(b.date));
    const pick = ms.find((m) => m.date >= TODAY) ?? ms[ms.length - 1];
    navigate(pick ? `/briefs?meeting=${pick.id}` : `/briefs?account=${id}`);
  };

  const runAi = () => {
    if (!meeting || !account) return;
    const deal = ws.deals.find((d) => d.accountId === account.id);
    const input: BriefDraftInput = {
      language: lang,
      companyName: brand.companyName,
      account: {
        name: account.name,
        owner: personName(ws, deal?.ownerId ?? account.ownerId),
        dealName: deal?.name ?? "",
        amountEur: deal?.amountEur ?? 0,
        stage: deal ? tx(`stage.${deal.stage}`) : "",
        closeDate: deal?.closeDate ?? "",
      },
      meeting: { title: meeting.title, date: meeting.date, briefDueDate: meeting.briefDueDate },
      stakeholders: ws.stakeholders.filter((s) => s.accountId === account.id).map((s) => ({ name: s.name, role: s.role, priority: s.priority })),
      evidence: accountEvidence.map((e) => ({ id: e.id, kind: e.kind, source: `${e.system} / ${e.sourceDoc}`, title: e.title, text: e.text })),
    };
    draftMut.mutate(
      { data: input },
      {
        onSuccess: (res) => {
          const content = fromDraft(res);
          setWorking(content);
          setIsAi(true);
          setAiMeta({ model: res.model, at: res.generatedAt });
          setViewVersion(null);
          actions.logAiDraft(meeting.id, res.model);
          toast({ title: t("briefs.aiDone"), description: t("briefs.aiDoneBody", { count: pointCount(content) }) });
        },
      },
    );
  };

  const save = () => {
    if (!meeting || !working) return;
    const sections = latest ? dirtySections : (SECTION_ORDER.filter((s) => s !== "stakeholderQuestions" && (s === "stakeholders" ? working.stakeholders.length : (working[s as PointSection]?.length ?? 0)) > 0) as SectionCode[]);
    const v = actions.saveBrief(meeting.id, working, sections, isAi);
    toast({ title: t("briefs.saved"), description: t("briefs.savedBody", { label: `${account?.name} · ${meeting.title}`, version: v }) });
  };

  const discard = () => {
    setWorking(baseRef.current ? (JSON.parse(JSON.stringify(baseRef.current)) as BriefContent) : null);
    setIsAi(false);
    setAiMeta(null);
  };

  const submit = () => {
    if (!brief || !latest) return;
    actions.submitBrief(brief.id);
    toast({ title: t("briefs.submitted"), description: t("briefs.submittedBody", { version: latest.version }) });
  };

  const doExport = (mode: "html" | "print") => {
    if (!approvedVersion || !meeting || !account) return;
    const deal = ws.deals.find((d) => d.accountId === account.id);
    const html = buildBriefHtml({
      version: approvedVersion,
      accountName: account.name,
      meetingTitle: meeting.title,
      meetingDate: fmtDate(meeting.date, "full"),
      dealLine: deal ? `${deal.name} · ${fmtMoney(deal.amountEur)} · ${tx(`stage.${deal.stage}`)}` : "",
      approver: personName(ws, approvedVersion.decidedBy),
      approvedAt: approvedVersion.decidedAt ? fmtDateTime(approvedVersion.decidedAt) : "",
      preparer: personName(ws, meeting.preparerId),
      evidence: ws.evidence,
      tx,
      lang,
    });
    if (mode === "html") downloadFile(`${brand.shortName}-brief-${account.name.replace(/\s+/g, "-")}-v${approvedVersion.version}.html`, html, "text/html");
    else openPrintView(html);
    actions.logExport("brief", `${account.name} · ${meeting.title} · v${approvedVersion.version}`, mode === "html" ? "HTML" : "Print");
    toast({ title: t("briefs.exported"), description: `${account.name} · v${approvedVersion.version}` });
  };

  const shown: BriefContent | null = isLatestView ? working : viewing?.content ?? null;
  const unresolved = shown ? unresolvedCount(shown) : 0;
  const aiErr = draftMut.error as { data?: { error?: string } | null; message?: string } | null;

  return (
    <div>
      {/* Header + selectors */}
      <div className="rise mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label-caps mb-1">{t("briefs.subtitle")}</div>
          <h1 className="text-[22px] font-semibold tracking-[-0.015em]">{t("briefs.title")}</h1>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <div className="label-caps">{t("briefs.selectAccount")}</div>
            <Select value={accountId || undefined} onValueChange={selectAccount}>
              <SelectTrigger className="h-8 w-[220px] bg-card text-[12.5px]" data-testid="select-brief-account">
                <SelectValue placeholder={t("briefs.selectAccount")} />
              </SelectTrigger>
              <SelectContent>
                {ws.accounts.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <div className="label-caps">{t("briefs.selectMeeting")}</div>
            <Select value={meeting?.id} onValueChange={(id) => navigate(`/briefs?meeting=${id}`)} disabled={!accountMeetings.length}>
              <SelectTrigger className="h-8 w-[260px] bg-card text-[12.5px]" data-testid="select-brief-meeting">
                <SelectValue placeholder={accountId ? t("briefs.noMeetings") : t("briefs.selectMeeting")} />
              </SelectTrigger>
              <SelectContent>
                {accountMeetings.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.title} · {fmtDate(m.date)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {!meeting || !account ? (
        <Panel className="rise">
          <EmptyState
            icon={FileSignature}
            title={t("briefs.pickMeeting")}
            hint={t("briefs.pickMeetingHint")}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {ws.meetings
                  .filter((m) => m.date >= TODAY)
                  .sort((a, b) => a.date.localeCompare(b.date))
                  .map((m) => (
                    <Button key={m.id} variant="outline" size="sm" onClick={() => navigate(`/briefs?meeting=${m.id}`)} data-testid={`button-pick-meeting-${m.id}`}>
                      {ws.accounts.find((a) => a.id === m.accountId)?.name} · {fmtDate(m.date, "dayMonth")}
                    </Button>
                  ))}
              </div>
            }
          />
        </Panel>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-3">
            {/* Meeting bar */}
            <div className="rise flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-card-border bg-card px-4 py-3">
              <div className="min-w-0">
                <div className="text-[14px] font-semibold">
                  {account.name} <span className="font-normal text-muted-foreground">· {meeting.title}</span>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[11.5px] text-muted-foreground tnum">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-3 w-3" />
                    {fmtDate(meeting.date, "full")} · {meeting.time}
                  </span>
                  <span className={cn(meeting.briefDueDate < TODAY && latest?.status !== "approved" && meeting.date >= TODAY && "font-semibold text-destructive")}>{t("briefs.due", { date: fmtDate(meeting.briefDueDate, "weekday") })}</span>
                  <span>
                    {t("common.preparer")}: {meeting.preparerId ? personName(ws, meeting.preparerId) : t("common.unassigned")}
                  </span>
                </div>
              </div>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                {latest ? <BriefStatusBadge status={latest.status} testId="status-current-brief" /> : <BriefStatusBadge status="not_started" testId="status-current-brief" />}
                {shown && (unresolved > 0 ? <Pill t="red">{t("briefs.unresolvedCount", { count: unresolved })}</Pill> : <Pill t="green">{t("briefs.allResolved")}</Pill>)}
              </div>
            </div>

            {/* Action bar */}
            <div className="rise sticky top-14 z-10 flex flex-wrap items-center gap-2 rounded-lg border border-card-border bg-card/95 px-3 py-2 backdrop-blur">
              <GuardedButton perm={aiPerm} size="sm" variant="outline" className="border-accent/70 bg-accent/15 hover:bg-accent/25" onClick={runAi} disabled={draftMut.isPending || !editableState} extraDisabledReason={!editableState && aiPerm.allowed ? t("briefs.lockedSubmitted") : undefined} data-testid="button-ai-draft">
                <Sparkles className={cn(draftMut.isPending && "animate-pulse")} /> {t("briefs.aiDraft")}
              </GuardedButton>
              <div className="mx-1 h-5 w-px bg-border" />
              <GuardedButton
                perm={perm("brief.edit")}
                size="sm"
                onClick={save}
                disabled={!dirty || !working}
                extraDisabledReason={!editableState && anyEditable ? t("briefs.lockedSubmitted") : undefined}
                data-testid="button-save-version"
              >
                <Save /> {t("briefs.saveVersion")}
              </GuardedButton>
              {dirty && (
                <Button size="sm" variant="ghost" onClick={discard} data-testid="button-discard">
                  <RotateCcw /> {t("briefs.discard")}
                </Button>
              )}
              <GuardedButton
                perm={submitPerm}
                size="sm"
                variant="outline"
                onClick={submit}
                extraDisabledReason={!latest ? t("reason.noBrief") : latest.status !== "draft" ? (latest.status === "submitted" ? t("briefs.lockedSubmitted") : t("briefs.submitUnsaved")) : dirty ? t("briefs.submitUnsaved") : undefined}
                data-testid="button-submit-brief"
              >
                <Send /> {t("briefs.submit")}
              </GuardedButton>
              <Button size="sm" variant="outline" onClick={() => setReviewOpen(true)} disabled={!latest} data-testid="button-open-review">
                <ShieldCheck /> {t("briefs.review")}
              </Button>
              <div className="ml-auto">
                {approvedVersion && exportPerm.allowed ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="sm" variant="outline" data-testid="button-export-brief">
                        <Download /> {t("briefs.export")} v{approvedVersion.version} <ChevronDown className="opacity-60" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => doExport("html")} data-testid="button-export-html">
                        <Download className="mr-2 h-3.5 w-3.5" /> {t("briefs.exportHtml")}
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => doExport("print")} data-testid="button-export-print">
                        <Printer className="mr-2 h-3.5 w-3.5" /> {t("briefs.exportPrint")}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <GuardedButton perm={exportPerm} size="sm" variant="outline" extraDisabledReason={!approvedVersion ? t("reason.notApproved") : undefined} data-testid="button-export-brief">
                    <Download /> {t("briefs.export")}
                  </GuardedButton>
                )}
              </div>
            </div>

            {/* Banners */}
            {draftMut.isPending && (
              <div className="rise overflow-hidden rounded-lg border border-accent/60 bg-card" data-testid="status-ai-running">
                <div className="flex items-center gap-3 px-4 py-3">
                  <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-accent/25 text-[hsl(38_60%_30%)]">
                    <Sparkles className="h-4 w-4" />
                    <span className="absolute inset-0 animate-ping rounded-full border border-accent/70" />
                  </span>
                  <div>
                    <div className="text-[13px] font-semibold">{t("briefs.aiRunning", { count: accountEvidence.length })}</div>
                    <div className="text-[11.5px] text-muted-foreground">{t("briefs.aiRunningHint")}</div>
                  </div>
                </div>
                <div className="space-y-2 px-4 pb-4">
                  {[92, 76, 84, 60].map((w, i) => (
                    <div key={i} className="shimmer h-2.5 rounded" style={{ width: `${w}%`, animationDelay: `${i * 120}ms` }} />
                  ))}
                </div>
              </div>
            )}
            {draftMut.isError && !draftMut.isPending && (
              <div className="rise flex items-start gap-3 rounded-lg border border-destructive/30 bg-[hsl(4_70%_97%)] px-4 py-3" data-testid="status-ai-error">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-destructive">{t("briefs.aiError")}</div>
                  <div className="mt-0.5 break-words text-[12px] text-foreground/80">{aiErr?.data?.error ?? aiErr?.message}</div>
                </div>
                <Button size="sm" variant="outline" onClick={runAi} data-testid="button-ai-retry">
                  <RotateCcw /> {t("common.retry")}
                </Button>
              </div>
            )}
            {isAi && isLatestView && (
              <div className="rise flex items-start gap-3 rounded-lg border border-dashed border-accent bg-accent/10 px-4 py-2.5" data-testid="status-ai-unsaved">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(38_60%_35%)]" />
                <div className="text-[12.5px]">
                  <span className="font-semibold">{t("briefs.aiUnsaved")}</span>
                  <span className="ml-2 text-muted-foreground">{t("briefs.aiUnsavedHint")}</span>
                  {aiMeta && <span className="ml-2 font-mono text-[10.5px] text-muted-foreground">{aiMeta.model}</span>}
                </div>
              </div>
            )}
            {!isAi && dirty && isLatestView && latest && (
              <div className="rise flex items-center gap-2 rounded-md bg-primary/[0.05] px-3 py-1.5 text-[12px] text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" /> {t("briefs.unsaved")}
                {(latest.status === "approved" || latest.status === "rejected") && <span className="text-muted-foreground">· {t("briefs.newVersion", { from: latest.version, to: latest.version + 1 })}</span>}
              </div>
            )}
            {isLatestView && latest?.status === "submitted" && (
              <Notice icon={Lock} tone="gold">
                {t("briefs.lockedSubmitted")}
              </Notice>
            )}
            {isLatestView && latest?.status === "rejected" && latest.rejectReason && (
              <Notice icon={XCircle} tone="red">
                {t("briefs.rejectedReason", { name: personName(ws, latest.decidedBy), reason: latest.rejectReason })}
              </Notice>
            )}
            {isLatestView && latest?.status === "approved" && (
              <Notice icon={CheckCircle2} tone="green">
                {t("briefs.approvedBy", { name: personName(ws, latest.decidedBy), date: latest.decidedAt ? fmtDateTime(latest.decidedAt) : "" })}
              </Notice>
            )}
            {!isLatestView && viewing && (
              <Notice icon={History} tone="navy">
                {t("briefs.viewing", { version: viewing.version })} · {tx(`status.${viewing.status}`)}
                <button type="button" className="ml-2 font-semibold underline" onClick={() => setViewVersion(null)}>
                  {t("briefs.latest")}
                </button>
              </Notice>
            )}
            {!anyEditable && shown && <Notice icon={Lock} tone="navy">{t("briefs.readOnlyBanner")}</Notice>}

            {/* Document */}
            {!shown ? (
              !draftMut.isPending && (
                <Panel className="rise">
                  <EmptyState
                    icon={FileSignature}
                    title={t("briefs.noBriefYet")}
                    hint={t("briefs.noBriefHint")}
                    action={
                      <div className="flex flex-wrap justify-center gap-2">
                        <GuardedButton perm={aiPerm} size="sm" onClick={runAi} data-testid="button-ai-draft-empty">
                          <Sparkles /> {t("briefs.aiDraft")}
                        </GuardedButton>
                        <GuardedButton
                          perm={perm("brief.edit", { section: "priorities" })}
                          size="sm"
                          variant="outline"
                          onClick={() => setWorking(emptyContent())}
                          data-testid="button-start-blank"
                        >
                          <Plus /> {t("briefs.startBlank")}
                        </GuardedButton>
                      </div>
                    }
                  />
                </Panel>
              )
            ) : (
              <article className={cn("rise rounded-lg border border-card-border bg-card shadow-[0_16px_40px_-30px_hsl(var(--primary)/0.45)] transition-opacity", draftMut.isPending && "opacity-40")} data-testid="brief-document">
                <div className="flex items-center justify-between border-b-2 border-primary px-5 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded bg-primary text-[10.5px] font-bold text-accent">{brand.logoInitials}</span>
                    <div className="leading-tight">
                      <div className="text-[11px] font-semibold text-primary">{brand.companyName}</div>
                      <div className="text-[10.5px] text-muted-foreground">
                        {t("export.title")} · {viewing && isLatestView && !dirty ? `v${viewing.version}` : !isLatestView && viewing ? `v${viewing.version}` : t("briefs.unsaved")}
                      </div>
                    </div>
                  </div>
                  {latest && isLatestView && <div className="text-[10.5px] text-muted-foreground">{t("briefs.lastEdited", { name: personName(ws, latest.lastEditedBy), when: fmtDateTime(latest.lastEditedAt) })}</div>}
                </div>
                <div className="divide-y divide-border/70">
                  <StakeholderSection
                    items={shown.stakeholders}
                    editable={isLatestView && editableState}
                    coreReason={sectionPerm("stakeholders")}
                    qReason={sectionPerm("stakeholderQuestions")}
                    evidence={accountEvidence}
                    onChange={(v) => setWorking((w) => (w ? { ...w, stakeholders: v } : w))}
                  />
                  {POINT_SECTIONS.map((s) => (
                    <PointSectionEditor
                      key={s}
                      section={s}
                      points={shown[s]}
                      editable={isLatestView && editableState}
                      perm={sectionPerm(s)}
                      evidence={accountEvidence}
                      onChange={(v) => setWorking((w) => (w ? { ...w, [s]: v } : w))}
                    />
                  ))}
                </div>
              </article>
            )}
          </div>

          {/* Right rail */}
          <div className="space-y-3">
            <Panel className="rise" title={t("briefs.versionHistory")}>
              {!brief || brief.versions.length === 0 ? (
                <div className="px-4 py-5 text-center text-[12px] text-muted-foreground">{t("briefs.noBriefYet")}</div>
              ) : (
                <ol className="stagger">
                  {[...brief.versions].reverse().map((v) => {
                    const active = (viewing?.version ?? latest?.version) === v.version;
                    return (
                      <li key={v.version}>
                        <button
                          type="button"
                          onClick={() => setViewVersion(v.version === latest?.version ? null : v.version)}
                          className={cn("relative flex w-full gap-3 px-4 py-2.5 text-left hover:bg-muted/40", active && "bg-accent/[0.12]")}
                          data-testid={`button-version-${v.version}`}
                        >
                          {active && <span className="absolute inset-y-0 left-0 w-[2px] bg-accent" />}
                          <span className="mt-0.5 font-mono text-[12px] font-semibold text-primary">v{v.version}</span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5">
                              <BriefStatusBadge status={v.status} />
                              {v.aiAssisted && <Sparkles className="h-3 w-3 text-[hsl(38_60%_40%)]" />}
                            </span>
                            <span className="mt-1 block text-[11px] text-muted-foreground">
                              {t("briefs.createdBy", { name: personName(ws, v.createdBy) })} · {fmtDate(v.createdAt.slice(0, 10), "dayMonth")}
                            </span>
                            {v.decidedBy && (
                              <span className="block text-[11px] text-muted-foreground">
                                {tx(`status.${v.status}`)} {t("briefs.versionBy", { name: personName(ws, v.decidedBy) })} · {v.decidedAt && fmtDate(v.decidedAt.slice(0, 10), "dayMonth")}
                              </span>
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </Panel>
            <SourcesPanel evidence={accountEvidence} />
          </div>
        </div>
      )}

      {meeting && brief && latest && <ReviewDrawer open={reviewOpen} onOpenChange={setReviewOpen} briefId={brief.id} version={latest} meetingLabel={`${account?.name} · ${meeting.title}`} meId={me.id} />}
    </div>
  );
}

function Notice({ icon: Icon, tone, children }: { icon: typeof Lock; tone: "gold" | "red" | "green" | "navy"; children: ReactNode }) {
  const map = {
    gold: "border-accent/60 bg-accent/10",
    red: "border-destructive/25 bg-[hsl(4_70%_97%)] text-[hsl(4_55%_35%)]",
    green: "border-[hsl(152_30%_80%)] bg-[hsl(152_35%_96%)] text-[hsl(152_45%_24%)]",
    navy: "border-primary/15 bg-primary/[0.04] text-primary",
  };
  return (
    <div className={cn("rise flex items-start gap-2 rounded-md border px-3 py-2 text-[12.5px]", map[tone])}>
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

function SectionHead({ title, count, locked, reason, action }: { title: string; count?: number; locked: boolean; reason?: string; action?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center gap-2">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-primary">{title}</h3>
      {count !== undefined && count > 0 && <Pill t="red">{count}</Pill>}
      {locked && reason && (
        <Tooltip>
          <TooltipTrigger asChild>
            <span tabIndex={0} className="inline-flex items-center gap-1 text-[10.5px] text-muted-foreground">
              <Lock className="h-3 w-3" />
            </span>
          </TooltipTrigger>
          <TooltipContent className="text-xs">{reason}</TooltipContent>
        </Tooltip>
      )}
      <div className="ml-auto">{action}</div>
    </div>
  );
}

function AttachEvidence({ evidence, onPick, testId }: { evidence: EvidenceItem[]; onPick: (id: string) => void; testId: string }) {
  const { t, tx } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className="inline-flex items-center gap-1 rounded border border-dashed border-border px-1.5 py-[1px] text-[10.5px] text-muted-foreground hover:border-primary/40 hover:text-primary" data-testid={testId}>
          <Paperclip className="h-3 w-3" /> {t("evidence.attach")}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[340px] p-0" align="start">
        <Command>
          <CommandInput placeholder={t("evidence.search")} className="text-[12.5px]" />
          <CommandList className="max-h-[260px]">
            <CommandEmpty>{t("evidence.noMatch")}</CommandEmpty>
            <CommandGroup>
              {evidence.map((e) => {
                const Icon = KIND_ICON[e.kind];
                return (
                  <CommandItem
                    key={e.id}
                    value={`${e.id} ${e.title}`}
                    onSelect={() => {
                      onPick(e.id);
                      setOpen(false);
                    }}
                    className="gap-2 text-[12px]"
                  >
                    <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{e.title}</span>
                      <span className="block font-mono text-[10px] text-muted-foreground">
                        {e.id} · {tx(`kind.${e.kind}`)}
                      </span>
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function PointSectionEditor({
  section,
  points,
  editable,
  perm,
  evidence,
  onChange,
}: {
  section: PointSection;
  points: BriefPoint[];
  editable: boolean;
  perm: { allowed: boolean; reason?: string };
  evidence: EvidenceItem[];
  onChange: (p: BriefPoint[]) => void;
}) {
  const { t, tx } = useI18n();
  const can = editable && perm.allowed;
  const upd = (id: string, patch: Partial<BriefPoint>) => onChange(points.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const unresolved = points.filter((p) => p.unresolved).length;
  return (
    <section className="px-5 py-4" data-testid={`section-${section}`}>
      <SectionHead
        title={tx(`section.${section}`)}
        count={unresolved}
        locked={!perm.allowed}
        reason={perm.reason}
        action={
          can && (
            <button type="button" onClick={() => onChange([...points, { id: uid("pt"), text: "", evidenceIds: [], unresolved: true }])} className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline" data-testid={`button-add-point-${section}`}>
              <Plus className="h-3 w-3" /> {t("briefs.addPoint")}
            </button>
          )
        }
      />
      {points.length === 0 ? (
        <div className="rounded border border-dashed border-border px-3 py-2.5 text-[12px] text-muted-foreground">{t("briefs.emptySection")}</div>
      ) : (
        <ul className="space-y-2">
          {points.map((p, idx) => (
            <li key={p.id} className={cn("group relative rounded-md border py-2 pl-3 pr-2 transition-colors", p.unresolved ? "border-destructive/30 bg-[hsl(4_70%_98%)]" : "border-transparent hover:border-border")} data-testid={`point-${section}-${idx}`}>
              <span className={cn("absolute left-0 top-2 bottom-2 w-[2px] rounded-full", p.unresolved ? "bg-destructive/60" : "bg-accent/70")} />
              {can ? (
                <AutoTextarea
                  value={p.text}
                  onChange={(e) => upd(p.id, { text: e.target.value })}
                  placeholder={t("briefs.newPoint")}
                  className="min-h-0 resize-none border-0 bg-transparent px-0 py-0 text-[13px] leading-relaxed shadow-none focus-visible:ring-0"
                  data-testid={`input-point-${section}-${idx}`}
                />
              ) : (
                <p className="text-[13px] leading-relaxed">{p.text}</p>
              )}
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {p.unresolved && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-1.5 py-[1px] text-[10.5px] font-semibold text-destructive" data-testid={`badge-unresolved-${section}-${idx}`}>
                    <AlertTriangle className="h-3 w-3" /> {t("briefs.unresolved")}
                  </span>
                )}
                {p.evidenceIds.map((eid) => (
                  <EvidenceChip key={eid} id={eid} onRemove={can ? () => upd(p.id, { evidenceIds: p.evidenceIds.filter((x) => x !== eid), unresolved: p.evidenceIds.length === 1 ? true : p.unresolved }) : undefined} />
                ))}
                {can && (
                  <>
                    <AttachEvidence
                      evidence={evidence.filter((e) => !p.evidenceIds.includes(e.id))}
                      onPick={(id) => upd(p.id, { evidenceIds: [...p.evidenceIds, id], unresolved: p.evidenceIds.length === 0 ? false : p.unresolved })}
                      testId={`button-attach-${section}-${idx}`}
                    />
                    <span className="ml-auto flex items-center gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
                      <IconBtn label={p.unresolved ? t("briefs.clearFlag") : t("briefs.flag")} onClick={() => upd(p.id, { unresolved: !p.unresolved })} testId={`button-flag-${section}-${idx}`}>
                        {p.unresolved ? <FlagOff className="h-3.5 w-3.5" /> : <Flag className="h-3.5 w-3.5" />}
                      </IconBtn>
                      <IconBtn label={t("briefs.removePoint")} onClick={() => onChange(points.filter((x) => x.id !== p.id))} testId={`button-remove-${section}-${idx}`}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </IconBtn>
                    </span>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function IconBtn({ label, onClick, children, testId }: { label: string; onClick: () => void; children: ReactNode; testId: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" onClick={onClick} className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground" data-testid={testId} aria-label={label}>
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent className="text-xs">{label}</TooltipContent>
    </Tooltip>
  );
}

function StakeholderSection({
  items,
  editable,
  coreReason,
  qReason,
  evidence,
  onChange,
}: {
  items: BriefStakeholderEntry[];
  editable: boolean;
  coreReason: { allowed: boolean; reason?: string };
  qReason: { allowed: boolean; reason?: string };
  evidence: EvidenceItem[];
  onChange: (v: BriefStakeholderEntry[]) => void;
}) {
  const { t } = useI18n();
  const canCore = editable && coreReason.allowed;
  const canQ = editable && qReason.allowed;
  const upd = (id: string, patch: Partial<BriefStakeholderEntry>) => onChange(items.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  return (
    <section className="px-5 py-4" data-testid="section-stakeholders">
      <SectionHead
        title={t("section.stakeholders")}
        locked={!coreReason.allowed && !qReason.allowed}
        reason={coreReason.reason}
        action={
          canCore && (
            <button type="button" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline" onClick={() => onChange([...items, { id: uid("bs"), name: "", role: "", priority: "", questions: ["", "", ""], evidenceIds: [] }])} data-testid="button-add-stakeholder">
              <Plus className="h-3 w-3" /> {t("briefs.addStakeholder")}
            </button>
          )
        }
      />
      {items.length === 0 ? (
        <div className="rounded border border-dashed border-border px-3 py-2.5 text-[12px] text-muted-foreground">{t("briefs.emptySection")}</div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-3">
          {items.map((s, idx) => (
            <div key={s.id} className="rounded-md border border-border bg-background/50 p-3" data-testid={`stakeholder-${idx}`}>
              {canCore ? (
                <div className="space-y-1">
                  <Input value={s.name} onChange={(e) => upd(s.id, { name: e.target.value })} placeholder={t("briefs.name")} className="h-7 text-[13px] font-semibold" data-testid={`input-sh-name-${idx}`} />
                  <Input value={s.role} onChange={(e) => upd(s.id, { role: e.target.value })} placeholder={t("briefs.role")} className="h-7 text-[11.5px]" data-testid={`input-sh-role-${idx}`} />
                  <Input value={s.priority === "Unavailable" ? t("common.unavailable") : s.priority} onChange={(e) => upd(s.id, { priority: e.target.value })} placeholder={t("briefs.priority")} className="h-7 text-[11.5px]" data-testid={`input-sh-priority-${idx}`} />
                </div>
              ) : (
                <div>
                  <div className="text-[13px] font-semibold">{s.name}</div>
                  <div className="text-[11.5px] text-muted-foreground">
                    {s.role} · <span className="text-foreground">{s.priority === "Unavailable" ? t("common.unavailable") : s.priority}</span>
                  </div>
                </div>
              )}
              <ol className="mt-2.5 space-y-1.5">
                {s.questions.map((q, qi) => (
                  <li key={qi} className="flex gap-1.5 text-[12px]">
                    <span className="mt-[3px] font-mono text-[10px] text-accent-foreground/60">{qi + 1}</span>
                    {canQ ? (
                      <AutoTextarea
                        value={q}
                        onChange={(e) => {
                          const qs = [...s.questions] as [string, string, string];
                          qs[qi] = e.target.value;
                          upd(s.id, { questions: qs });
                        }}
                        placeholder={t("briefs.question", { n: qi + 1 })}
                        className="min-h-0 resize-none px-1.5 py-1 text-[12px] leading-snug"
                        data-testid={`input-sh-q-${idx}-${qi}`}
                      />
                    ) : (
                      <span className="leading-snug">{q || "–"}</span>
                    )}
                  </li>
                ))}
              </ol>
              <div className="mt-2 flex flex-wrap gap-1">
                {s.evidenceIds.map((e) => (
                  <EvidenceChip key={e} id={e} onRemove={canCore ? () => upd(s.id, { evidenceIds: s.evidenceIds.filter((x) => x !== e) }) : undefined} />
                ))}
                {canCore && <AttachEvidence evidence={evidence.filter((e) => !s.evidenceIds.includes(e.id))} onPick={(id) => upd(s.id, { evidenceIds: [...s.evidenceIds, id] })} testId={`button-attach-sh-${idx}`} />}
                {canCore && (
                  <button type="button" className="ml-auto text-muted-foreground hover:text-destructive" onClick={() => onChange(items.filter((x) => x.id !== s.id))} data-testid={`button-remove-sh-${idx}`} aria-label={t("common.remove")}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function SourcesPanel({ evidence }: { evidence: EvidenceItem[] }) {
  const { t, tx } = useI18n();
  const { open } = useEvidence();
  return (
    <Panel className="rise" title={t("briefs.sourcesPanel")} subtitle={t("briefs.evidenceCount", { count: evidence.length })}>
      <ul className="max-h-[420px] divide-y divide-border/60 overflow-y-auto">
        {evidence.map((e) => {
          const Icon = KIND_ICON[e.kind];
          return (
            <li key={e.id}>
              <button type="button" onClick={() => open(e.id)} className="flex w-full items-start gap-2 px-4 py-2 text-left hover:bg-muted/40" data-testid={`button-source-${e.id}`}>
                <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-medium">{e.title}</span>
                  <span className="block font-mono text-[10px] text-muted-foreground">
                    {e.id} · {tx(`kind.${e.kind}`)}
                  </span>
                </span>
                <ExternalLink className="mt-0.5 h-3 w-3 shrink-0 text-muted-foreground/60" />
              </button>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function ReviewDrawer({ open, onOpenChange, briefId, version, meetingLabel, meId }: { open: boolean; onOpenChange: (o: boolean) => void; briefId: string; version: BriefVersion; meetingLabel: string; meId: string }) {
  const { ws, actions, role } = useWorkspace();
  const { t, tx, fmtDateTime } = useI18n();
  const perm = usePerm();
  const { toast } = useToast();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [err, setErr] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const p = perm("brief.approve", { createdById: version.createdBy, lastEditorId: version.lastEditedBy });
  const submitted = version.status === "submitted";
  const unresolved = unresolvedCount(version.content);
  const cited = citedIds(version.content);
  const sod = role === "cfo" && (version.lastEditedBy === meId || version.createdBy === meId);
  const notSubmittedReason = !submitted ? t("reason.notSubmitted") : undefined;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full overflow-y-auto bg-card sm:max-w-[560px]" data-testid="drawer-review">
          <SheetHeader className="text-left">
            <div className="label-caps">{t("review.title")}</div>
            <SheetTitle className="text-[17px]">{meetingLabel}</SheetTitle>
            <SheetDescription className="flex items-center gap-2">
              {t("review.version", { version: version.version, status: tx(`status.${version.status}`) })}
            </SheetDescription>
          </SheetHeader>

          {celebrate && (
            <div className="pop mt-4 flex items-center gap-3 rounded-lg border border-[hsl(152_30%_80%)] bg-[hsl(152_35%_96%)] px-4 py-3 text-[hsl(152_45%_24%)]">
              <CheckCircle2 className="h-6 w-6" />
              <div className="text-[13px] font-semibold">{t("review.approved")}</div>
            </div>
          )}

          <div className="mt-4 grid grid-cols-3 gap-2">
            <Stat label={t("common.status")} value={<BriefStatusBadge status={version.status} />} />
            <Stat label={t("review.unresolved")} value={<span className={cn("text-[20px] font-semibold tnum", unresolved > 0 ? "text-destructive" : "text-[hsl(152_45%_30%)]")}>{unresolved}</span>} />
            <Stat label={t("review.evidence")} value={<span className="text-[20px] font-semibold tnum">{cited.length}</span>} />
          </div>

          <div className="mt-3 space-y-1 text-[12px] text-muted-foreground">
            <div>{t("briefs.createdBy", { name: personName(ws, version.createdBy) })} · {fmtDateTime(version.createdAt)}</div>
            <div>{t("briefs.lastEdited", { name: personName(ws, version.lastEditedBy), when: fmtDateTime(version.lastEditedAt) })}</div>
            {version.submittedBy && version.submittedAt && <div>{t("review.submittedBy", { name: personName(ws, version.submittedBy), when: fmtDateTime(version.submittedAt) })}</div>}
          </div>

          <div className="mt-4 space-y-2">
            {sod && submitted && (
              <div className="flex items-start gap-2 rounded-md border border-accent bg-accent/15 px-3 py-2.5 text-[12.5px]" data-testid="notice-sod">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(38_60%_32%)]" />
                <span>{version.lastEditedBy === meId ? t("review.sodNotice") : t("review.sodNoticeCreated")}</span>
              </div>
            )}
            {role !== "cfo" && submitted && (
              <div className="flex items-start gap-2 rounded-md border border-primary/15 bg-primary/[0.04] px-3 py-2 text-[12.5px] text-primary">
                <Lock className="mt-0.5 h-3.5 w-3.5" /> {t("review.roleNotice")}
              </div>
            )}
            {!submitted && (
              <div className="rounded-md border border-border bg-muted/50 px-3 py-2 text-[12.5px] text-muted-foreground">{t("review.notSubmitted")}</div>
            )}
            {unresolved > 0 && (
              <div className="flex items-start gap-2 rounded-md border border-destructive/25 bg-[hsl(4_70%_97%)] px-3 py-2 text-[12.5px] text-[hsl(4_55%_35%)]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5" /> {t("review.unresolvedWarn", { count: unresolved })}
              </div>
            )}
          </div>

          <div className="mt-4 flex gap-2">
            <GuardedButton
              perm={p}
              extraDisabledReason={notSubmittedReason}
              className="flex-1 bg-[hsl(152_40%_30%)] text-white hover:bg-[hsl(152_40%_26%)]"
              onClick={() => {
                actions.approveBrief(briefId);
                setCelebrate(true);
                toast({ title: t("review.approved"), description: t("review.approvedBody", { version: version.version }) });
                setTimeout(() => setCelebrate(false), 2400);
              }}
              data-testid="button-approve"
            >
              <CheckCircle2 /> {t("review.approve")}
            </GuardedButton>
            <GuardedButton
              perm={p}
              extraDisabledReason={notSubmittedReason}
              variant="outline"
              className="flex-1 border-destructive/40 text-destructive"
              onClick={() => {
                setReason("");
                setErr(false);
                setRejectOpen(true);
              }}
              data-testid="button-reject"
            >
              <XCircle /> {t("review.reject")}
            </GuardedButton>
          </div>

          <div className="mt-6 space-y-4">
            {(["stakeholders", ...POINT_SECTIONS] as const).map((s) => (
              <div key={s}>
                <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.09em] text-primary">{tx(`section.${s}`)}</div>
                {s === "stakeholders" ? (
                  <ul className="space-y-1 text-[12.5px]">
                    {version.content.stakeholders.map((x) => (
                      <li key={x.id}>
                        <span className="font-medium">{x.name}</span> <span className="text-muted-foreground">· {x.role} · {x.priority}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <ul className="space-y-1.5">
                    {version.content[s].map((pt) => (
                      <li key={pt.id} className={cn("rounded border-l-2 py-0.5 pl-2 text-[12.5px]", pt.unresolved ? "border-destructive/60" : "border-accent/70")}>
                        {pt.text}
                        <div className="mt-1 flex flex-wrap gap-1">
                          {pt.unresolved && <Pill t="red">{t("briefs.unresolved")}</Pill>}
                          {pt.evidenceIds.map((e) => (
                            <EvidenceChip key={e} id={e} />
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>{t("review.rejectTitle")}</DialogTitle>
            <DialogDescription>{t("review.rejectBody")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">{t("review.reason")}</label>
            <Textarea
              rows={4}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setErr(false);
              }}
              data-testid="input-reject-reason"
              className={cn(err && "border-destructive")}
            />
            {err && <p className="text-[11.5px] text-destructive">{t("review.reasonRequired")}</p>}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRejectOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              variant="destructive"
              data-testid="button-confirm-reject"
              onClick={() => {
                if (!reason.trim()) return setErr(true);
                actions.rejectBrief(briefId, reason.trim());
                setRejectOpen(false);
                toast({ title: t("review.rejected"), description: t("review.rejectedBody") });
              }}
            >
              {t("review.reject")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-md border border-border bg-background/60 px-3 py-2">
      <div className="label-caps">{label}</div>
      <div className="mt-1">{value}</div>
    </div>
  );
}

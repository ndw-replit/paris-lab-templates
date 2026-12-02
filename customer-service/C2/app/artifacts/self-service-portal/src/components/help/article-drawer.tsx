import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Lock, RotateCw, Save, Send, Sparkles } from 'lucide-react';
import { useDraftHelpArticle } from '@workspace/api-client-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { brand } from '@/config/brand';
import { SOURCE_FACTS } from '@/data/seed';
import { isEditable, sodBlock } from '@/lib/workflow';
import { fmt, useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import type { Article } from '@/store/types';
import { GatedButton, KV, Note, Ref, SodBanner, StatusBadge, useDeny } from '@/components/common';
import { ItemStatusBadge, RecordHistory } from '@/components/governance';

export function ArticleDrawer({ article, onClose }: { article: Article | null; onClose: () => void }) {
  return (
    <Sheet open={!!article} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-[640px]">
        {article && <ArticleDetail key={article.ref} article={article} />}
      </SheetContent>
    </Sheet>
  );
}

function ArticleDetail({ article }: { article: Article }) {
  const { t, lang, date } = useI18n();
  const { state, person, updateArticle, applyAiDraft, submitArticle } = useStore();
  const deny = useDeny();
  const { toast } = useToast();
  const [question, setQuestion] = useState(article.question);
  const [body, setBody] = useState(article.body);
  const [model, setModel] = useState<string | null>(null);
  const draft = useDraftHelpArticle();
  const facts = SOURCE_FACTS[article.topic][lang];
  const editable = isEditable(article.status);
  const roleDeny = deny('manage_articles');
  const editDeny = roleDeny ?? (!editable ? t.denied.readOnly : null);
  const dirty = question !== article.question || body !== article.body;
  const sod = article.status === 'submitted' ? sodBlock(article, person) : null;
  const history = state.audit.filter((e) => e.recordType === 'article' && e.recordRef === article.ref);

  const lastSynced = useRef(article.body);
  useEffect(() => {
    if (article.body !== lastSynced.current) {
      lastSynced.current = article.body;
      setBody(article.body);
    }
  }, [article.body]);

  const runDraft = () => {
    draft.mutate(
      { data: { question, topic: t.topics[article.topic], facts, language: lang, companyName: brand.companyName } },
      {
        onSuccess: (res) => {
          if (applyAiDraft(article.ref, res.body, res.model)) {
            lastSynced.current = res.body;
            setBody(res.body);
            setModel(res.model);
            toast({ title: t.help.aiDone, description: t.help.aiDoneBody });
          }
        },
      },
    );
  };

  const err = draft.error as { data?: { error?: string } | null; message?: string } | null;
  const errMsg = err ? err.data?.error ?? err.message ?? '' : '';
  const words = body.trim() ? body.trim().split(/\s+/).length : 0;

  return (
    <div className="flex min-h-full flex-col">
      <SheetHeader className="space-y-2 border-b border-border bg-card px-6 py-5 text-left">
        <div className="flex items-center gap-2">
          <Ref>{article.ref}</Ref>
          <ItemStatusBadge status={article.status} />
          <StatusBadge tone="neutral">{t.topics[article.topic]}</StatusBadge>
        </div>
        <SheetTitle className="text-xl font-semibold tracking-tight text-primary">{article.question}</SheetTitle>
        <SheetDescription asChild>
          <dl className="grid grid-cols-3 gap-3 pt-1">
            <KV label={t.common.author}>{article.author}</KV>
            <KV label={t.common.lastEditedBy}>{article.lastEditedBy}</KV>
            <KV label={t.help.colReviewDate}>{date(article.reviewDate)}</KV>
          </dl>
        </SheetDescription>
      </SheetHeader>

      <div className="space-y-3 px-6 pt-4">
        {sod && <SodBanner kind={sod} />}
        {article.status === 'approved' && <Note icon={CheckCircle2} tone="info">{t.help.approvedNote}</Note>}
        {article.status === 'submitted' && <Note icon={Lock}>{t.help.submittedNote}</Note>}
        {article.status === 'rejected' && <Note icon={AlertCircle} tone="warn">{fmt(t.help.rejectedNote, { reason: article.rejectReason ?? '' })}</Note>}
      </div>

      <Tabs defaultValue="article" className="flex-1 px-6 pb-6 pt-4">
        <TabsList>
          <TabsTrigger value="facts" data-testid="tab-facts">{t.help.tabFacts}</TabsTrigger>
          <TabsTrigger value="article" data-testid="tab-article">{t.help.tabArticle}</TabsTrigger>
          <TabsTrigger value="history" data-testid="tab-history">{t.help.tabHistory}</TabsTrigger>
        </TabsList>

        <TabsContent value="facts" className="mt-4">
          <p className="mb-3 text-xs text-muted-foreground">{fmt(t.help.factsIntro, { topic: t.topics[article.topic] })}</p>
          <ol className="space-y-2">
            {facts.map((f, i) => (
              <li key={i} className="flex gap-3 rounded-lg border border-border bg-card p-3 text-sm leading-relaxed">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/40 text-[11px] font-semibold text-accent-foreground">{i + 1}</span>
                {f}
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[11px] text-muted-foreground">{t.common.source}: HubSpot · “Self-service portal - phase 1 scope”</p>
        </TabsContent>

        <TabsContent value="article" className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="art-q">{t.fields.question}</Label>
            <Input id="art-q" value={question} disabled={!!editDeny} onChange={(e) => setQuestion(e.target.value)} data-testid="input-article-question" />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="art-body">{t.fields.body}</Label>
              <GatedButton size="sm" variant="outline" reason={editDeny} disabled={draft.isPending || !question.trim()} onClick={runDraft} data-testid="button-draft-ai" className="border-accent/70 bg-accent/15 hover:bg-accent/30">
                <Sparkles className="mr-1.5 h-3.5 w-3.5 text-accent-foreground" />
                {draft.isPending ? t.help.drafting : t.help.draftAi}
              </GatedButton>
            </div>
            {draft.isPending ? (
              <div className="space-y-2 rounded-md border border-border bg-card p-3" data-testid="ai-loading">
                <Skeleton className="h-3 w-11/12" />
                <Skeleton className="h-3 w-10/12" />
                <Skeleton className="h-3 w-9/12" />
                <Skeleton className="h-3 w-7/12" />
              </div>
            ) : (
              <Textarea id="art-body" rows={10} value={body} disabled={!!editDeny} onChange={(e) => setBody(e.target.value)} placeholder={t.help.bodyHint} className="leading-relaxed" data-testid="input-article-body" />
            )}
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{fmt(t.help.words, { count: words })}</span>
              {model && <span className="flex items-center gap-1"><Sparkles className="h-3 w-3" />{fmt(t.help.generatedBy, { model })}</span>}
            </div>
            {draft.isError && (
              <div className="flex items-start justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3" data-testid="ai-error">
                <div className="flex gap-2 text-sm text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <div className="font-medium">{t.help.aiFailed}</div>
                    <div className="text-xs">{errMsg}</div>
                  </div>
                </div>
                <Button size="sm" variant="outline" onClick={runDraft} data-testid="button-retry-ai">
                  <RotateCw className="mr-1.5 h-3.5 w-3.5" />{t.common.retry}
                </Button>
              </div>
            )}
          </div>
          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
            <GatedButton
              variant="outline"
              reason={editDeny}
              disabled={!dirty || !question.trim()}
              onClick={() => {
                if (updateArticle(article.ref, { question: question.trim(), body })) toast({ title: fmt(t.help.saved, { ref: article.ref }) });
              }}
              data-testid="button-save-article"
            >
              <Save className="mr-1.5 h-4 w-4" />{t.common.saveChanges}
            </GatedButton>
            <GatedButton
              reason={roleDeny ?? (article.status !== 'draft' ? (editable ? t.denied.onlyDraft : t.denied.readOnly) : !body.trim() ? t.denied.bodyRequired : null)}
              onClick={() => {
                if (dirty) updateArticle(article.ref, { question: question.trim(), body });
                if (submitArticle(article.ref)) toast({ title: fmt(t.help.submitted, { ref: article.ref }) });
              }}
              data-testid="button-submit-article"
            >
              <Send className="mr-1.5 h-4 w-4" />{t.common.submit}
            </GatedButton>
          </div>
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          <RecordHistory entries={history} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

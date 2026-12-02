import { useState } from 'react';
import { Database, FileText, NotebookPen, Plus } from 'lucide-react';
import type { CriterionKey } from '@workspace/api-client-react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { GuardedButton } from '@/components/guarded-button';
import { EmptyState } from '@/components/empty-state';
import { BoolValue } from '@/components/badges';
import { JOB } from '@/data/seed';
import { useI18n } from '@/i18n/i18n';
import { ALL_CRITERIA, criterionKind } from '@/lib/criteria';
import { fmtDate, fmtDateTime } from '@/lib/format';
import { gate, personById } from '@/lib/permissions';
import type { Application } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/store';

export function EvidenceValue({ app, k }: { app: Application; k: CriterionKey }) {
  const { t } = useI18n();
  switch (k) {
    case 'years_hvac':
      return <span className="text-xs font-medium tabular">{t('val.years', { n: app.yearsHvac })}</span>;
    case 'f_gas_cat1':
      return <BoolValue value={app.fGasCat1} />;
    case 'licence_b':
      return <BoolValue value={app.licenceB} />;
    case 'br_clearance':
      return <BoolValue value={app.brClearance} />;
    case 'english':
      return app.english ? <span className="text-xs">{app.english}</span> : <span className="text-xs italic text-muted-foreground">{t('val.notProvided')}</span>;
    case 'location':
      return <span className="text-xs">{app.location}</span>;
  }
}

export function KindTag({ k }: { k: CriterionKey }) {
  const { t } = useI18n();
  const kind = criterionKind(k);
  return (
    <span
      className={cn(
        'rounded px-1.5 text-[10px] font-semibold uppercase tracking-wide',
        kind === 'must' && 'bg-primary/10 text-primary',
        kind === 'nice' && 'bg-accent-soft text-accent-foreground',
        kind === 'context' && 'bg-muted text-muted-foreground',
      )}
    >
      {t(`kind.${kind}`)}
    </span>
  );
}

export function EvidenceTab({ app }: { app: Application }) {
  const { t, lang } = useI18n();
  const { ws, person, addNote } = useStore();
  const [text, setText] = useState('');
  const [adding, setAdding] = useState(false);
  const notes = ws.notes.filter((n) => n.appId === app.id).sort((a, b) => b.at.localeCompare(a.at));
  const noteGate = gate(person, 'add_evidence_note');

  return (
    <div className="space-y-5">
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{t('evidence.asReceived')}</h3>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Database className="h-3 w-3" />
            {t('evidence.source', { source: app.source, date: fmtDate(app.receivedDate, lang) })}
          </span>
        </div>
        <div className="overflow-hidden rounded-lg border border-card-border bg-card">
          <table className="w-full text-left">
            <tbody>
              {ALL_CRITERIA.map((k) => (
                <tr key={k} className="border-b border-border/60 last:border-0" data-testid={`row-evidence-${k}`}>
                  <td className="w-[46%] px-3 py-2 text-[12.5px] text-foreground">{t(`crit.${k}`)}</td>
                  <td className="px-3 py-2">
                    <EvidenceValue app={app} k={k} />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <KindTag k={k} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">{t('evidence.locationNote')}</p>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            {t('evidence.notes')} <span className="tabular">({notes.length})</span>
          </h3>
          {!adding && (
            <GuardedButton gate={noteGate} size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => setAdding(true)} data-testid="button-add-note">
              <Plus className="h-3.5 w-3.5" />
              {t('evidence.addNote')}
            </GuardedButton>
          )}
        </div>
        {adding && (
          <div className="mb-3 rounded-lg border border-primary/30 bg-card p-3 rise-in">
            <Textarea
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t('evidence.notePlaceholder')}
              className="min-h-[84px] text-[13px]"
              data-testid="input-note"
            />
            <div className="mt-2 flex items-center justify-between">
              <p className="text-[11px] text-muted-foreground">{t('evidence.noteHint')}</p>
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => { setAdding(false); setText(''); }}>
                  {t('common.cancel')}
                </Button>
                <Button
                  size="sm"
                  className="h-7 text-xs"
                  disabled={!text.trim()}
                  onClick={() => {
                    addNote(app.id, text);
                    setText('');
                    setAdding(false);
                  }}
                  data-testid="button-save-note"
                >
                  {t('evidence.saveNote')}
                </Button>
              </div>
            </div>
          </div>
        )}
        {notes.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border">
            <EmptyState icon={NotebookPen} title={t('evidence.noNotes')} body={t('evidence.noNotesBody')} className="py-8" />
          </div>
        ) : (
          <ul className="space-y-2">
            {notes.map((n) => {
              const p = personById(n.personId);
              return (
                <li key={n.id} className="rounded-lg border border-card-border bg-card p-3" data-testid={`note-${n.id}`}>
                  <div className="mb-1.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-secondary text-[9px] font-semibold text-primary">{p?.initials}</span>
                    <span className="font-medium text-foreground">{p?.name}</span>
                    <span>{p && t(`role.${p.role}`)}</span>
                    <span className="ml-auto">{fmtDateTime(n.at, lang)}</span>
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-foreground">{n.text}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          <FileText className="h-3.5 w-3.5" />
          {t('evidence.jobDescription')}
        </h3>
        <blockquote className="rounded-lg border-l-[3px] border-accent bg-card px-4 py-3 text-[12.5px] leading-relaxed text-foreground">
          {JOB.description}
          <span className="mt-1.5 block text-[10.5px] text-muted-foreground">{t('evidence.sourceLanguage')}</span>
        </blockquote>
      </section>
    </div>
  );
}

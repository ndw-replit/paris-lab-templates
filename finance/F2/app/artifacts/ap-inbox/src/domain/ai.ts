import { useCallback, useState } from 'react';
import { useDraftResolution, type ResolutionDraft, type ResolutionDraftRequest } from '@workspace/api-client-react';
import { brand, type Language } from '@/config/brand';
import { matchingPolicy, people } from '@/data/seed';
import { translate } from '@/i18n/I18nProvider';
import type { TranslationKey } from '@/i18n/translations';
import { ALLOWED_RESOLUTION_ACTIONS } from './permissions';
import { candidatePurchaseOrders, emailsFor, evidenceFor } from './selectors';
import type { Person, ResolutionAction, WorkspaceData } from './types';

/** Builds the request sent to the AI drafting route from the current workspace state. */
export function buildDraftRequest(
  data: WorkspaceData,
  invoiceKey: string,
  person: Person,
  lang: Language,
): ResolutionDraftRequest | null {
  const invoice = data.invoices.find((i) => i.key === invoiceKey);
  const match = data.matching.results[invoiceKey];
  if (!invoice || !match?.flagged || !match.reason) return null;
  const allowedActions = ALLOWED_RESOLUTION_ACTIONS[person.role];
  if (allowedActions.length === 0) return null;

  const po = match.effectivePo ? data.purchaseOrders.find((p) => p.poNumber === match.effectivePo) ?? null : null;
  const dup = match.duplicateOfKey ? data.invoices.find((i) => i.key === match.duplicateOfKey) : undefined;
  const toPo = (p: (typeof data.purchaseOrders)[number]) => ({
    poNumber: p.poNumber,
    supplier: p.supplier,
    amountEur: p.amount,
    poDate: p.poDate,
    costCentre: p.costCentre,
  });

  return {
    language: lang,
    allowedActions,
    requestedBy: { name: person.name, role: translate('en', `role.${person.role}` as TranslationKey) },
    companyName: brand.companyName,
    invoice: {
      invoiceNumber: invoice.invoiceNumber,
      receivedDate: invoice.receivedDate,
      supplier: invoice.current.supplier,
      poNumber: invoice.linkedPo ?? invoice.current.poNumber,
      amountEur: invoice.current.amount,
      invoiceDate: invoice.current.invoiceDate,
      description: invoice.current.description,
      receivedPoNumber: invoice.received.poNumber,
      receivedAmountEur: invoice.received.amount,
    },
    purchaseOrder: po ? toPo(po) : null,
    candidatePurchaseOrders: po ? [] : candidatePurchaseOrders(data, invoice).map(toPo),
    exception: {
      reason: match.reason,
      variancePct: match.variancePct,
      varianceEur: match.varianceEur,
      exposureEur: match.exposureEur,
      duplicateOf: dup
        ? { invoiceNumber: dup.invoiceNumber, receivedDate: dup.receivedDate, amountEur: dup.current.amount }
        : null,
    },
    policy: matchingPolicy.text,
    emails: emailsFor(data, invoiceKey).map((e) => ({
      from: `${e.fromName} <${e.from}>`,
      to: `${e.toName} <${e.to}>`,
      date: e.date,
      subject: e.subject,
      body: e.body,
    })),
    evidence: evidenceFor(data, invoiceKey).map((e) => ({
      title: e.title,
      note: `${e.note} (${people.find((p) => p.id === e.addedBy)?.name ?? e.addedBy}, ${e.addedAt.slice(0, 10)})`,
    })),
  };
}

export type AiDraftState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; draft: ResolutionDraft & { nextAction: ResolutionAction } };

/**
 * Calls the AI drafting route. Returns the draft for the user to edit; nothing is
 * saved until they save it. On failure, `state.status === 'error'` and `retry()` re-sends.
 */
export function useResolutionAiDraft() {
  const mutation = useDraftResolution();
  const [state, setState] = useState<AiDraftState>({ status: 'idle' });
  const [lastRequest, setLastRequest] = useState<ResolutionDraftRequest | null>(null);

  const run = useCallback(
    async (request: ResolutionDraftRequest): Promise<ResolutionDraft | null> => {
      setLastRequest(request);
      setState({ status: 'loading' });
      try {
        const draft = await mutation.mutateAsync({ data: request });
        setState({ status: 'ready', draft: draft as ResolutionDraft & { nextAction: ResolutionAction } });
        return draft;
      } catch (err) {
        setState({ status: 'error', message: errorMessage(err) });
        return null;
      }
    },
    [mutation],
  );

  const retry = useCallback(() => (lastRequest ? run(lastRequest) : Promise.resolve(null)), [lastRequest, run]);
  const reset = useCallback(() => setState({ status: 'idle' }), []);

  return { state, run, retry, reset };
}

function errorMessage(err: unknown): string {
  if (err && typeof err === 'object') {
    const data = (err as { data?: unknown }).data;
    if (data && typeof data === 'object' && typeof (data as { error?: unknown }).error === 'string') {
      return (data as { error: string }).error;
    }
    const message = (err as { message?: unknown }).message;
    if (typeof message === 'string' && message) return message;
  }
  return String(err);
}

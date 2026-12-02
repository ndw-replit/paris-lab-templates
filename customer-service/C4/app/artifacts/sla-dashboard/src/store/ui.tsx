import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { QueueName } from '@/types';

export type QueueTab = 'facts' | 'tickets' | 'note';
interface UiCtx {
  queue: { name: QueueName; tab: QueueTab; highlight?: string } | null;
  planId: string | null;
  openQueue: (name: QueueName, tab?: QueueTab, highlight?: string) => void;
  closeQueue: () => void;
  openPlan: (id: string) => void;
  closePlan: () => void;
  setQueueTab: (tab: QueueTab) => void;
}
const Ctx = createContext<UiCtx | null>(null);

export function UiProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<UiCtx['queue']>(null);
  const [planId, setPlanId] = useState<string | null>(null);
  const openQueue = useCallback((name: QueueName, tab: QueueTab = 'facts', highlight?: string) => {
    setPlanId(null);
    setQueue({ name, tab, highlight });
  }, []);
  const closeQueue = useCallback(() => setQueue(null), []);
  const openPlan = useCallback((id: string) => {
    setQueue(null);
    setPlanId(id);
  }, []);
  const closePlan = useCallback(() => setPlanId(null), []);
  const setQueueTab = useCallback((tab: QueueTab) => setQueue((q) => (q ? { ...q, tab } : q)), []);
  const value = useMemo(
    () => ({ queue, planId, openQueue, closeQueue, openPlan, closePlan, setQueueTab }),
    [queue, planId, openQueue, closeQueue, openPlan, closePlan, setQueueTab],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useUi() {
  const c = useContext(Ctx);
  if (!c) throw new Error('UiProvider missing');
  return c;
}

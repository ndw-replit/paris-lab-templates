import { useSyncExternalStore } from 'react';
import { createSeed, SCHEMA_VERSION } from '@/data/seed';
import type { AppState } from '@/data/types';

const STORAGE_KEY = 'kestrel-poc-studio:state:v3';

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed.schema === SCHEMA_VERSION) return parsed;
    }
  } catch {
    /* ignore corrupt storage */
  }
  return createSeed();
}

let state: AppState = load();
const listeners = new Set<() => void>();

export function getState(): AppState {
  return state;
}

export function setState(fn: (s: AppState) => AppState): void {
  state = fn(state);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage full or unavailable */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, getState);
}

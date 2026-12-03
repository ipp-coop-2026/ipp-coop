/**
 * P06 browser store, under its own localStorage key beside Launchpad's. All records are synthetic.
 */
import { useSyncExternalStore } from "react";
import { seedP06 } from "./seed";
import type { P06State, Result } from "./types";

export const P06_KEY = "ipp-p06-skills-v1";

let cache: P06State | null = null;
const listeners = new Set<() => void>();

const valid = (x: unknown): x is P06State => {
  const s = x as P06State | null;
  return (
    !!s &&
    s.version === 1 &&
    ["learners", "gaps", "evidence", "history"].every((k) =>
      Array.isArray((s as unknown as Record<string, unknown>)[k]),
    )
  );
};

function load(): P06State {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(P06_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    cache = valid(parsed) ? parsed : seedP06();
  } catch {
    cache = seedP06();
  }
  return cache;
}

export function saveP06(s: P06State) {
  cache = s;
  try {
    window.localStorage.setItem(P06_KEY, JSON.stringify(s));
  } catch {
    /* storage blocked: keep the in-memory copy */
  }
  listeners.forEach((l) => l());
}

export const getP06 = (): P06State => load();

/** Applies a rules action. Saves the new state when it worked and returns the result for the page. */
export function runP06(action: (s: P06State) => Result): Result {
  const r = action(load());
  if (r.ok) saveP06(r.state);
  return r;
}

/** "Reset demo data": back to the seed. */
export function resetP06(): void {
  saveP06(seedP06());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** P06 state; null during server rendering and before hydration. */
export function useP06(): P06State | null {
  return useSyncExternalStore(subscribe, load, () => null);
}

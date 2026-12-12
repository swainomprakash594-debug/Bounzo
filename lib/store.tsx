"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { seedState } from "./seed";
import type { AppState } from "./types";

const STORAGE_KEY = "bounzo-v1";

interface StoreValue {
  state: AppState;
  hydrated: boolean;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  /** Apply a pure engine-style updater and persist via the normal effect. */
  update: (fn: (current: AppState) => AppState) => void;
  resetDemo: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

const EMPTY_STATE: AppState = {
  lockers: [],
  compartments: [],
  orders: [],
  reservations: [],
  events: [],
};

export function StoreProvider({ children }: { children: ReactNode }) {
  // Start empty for SSR/prerender safety (Next blocks Date.now() during prerender),
  // then load persisted state or the seed on the client after mount.
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AppState;
        if (parsed && Array.isArray(parsed.orders) && Array.isArray(parsed.compartments)) {
          // One-time sync from the external localStorage system after mount (intentional).
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setState(parsed);
          setHydrated(true);
          return;
        }
      }
    } catch {
      // Corrupt storage -> fall through to a fresh seed.
    }
    setState(seedState());
    setHydrated(true);
  }, []);

  // Persist after hydration so the seed does not overwrite a saved session on first paint.
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full/blocked (private mode) — demo continues in-memory.
    }
  }, [state, hydrated]);

  const update = useCallback((fn: (current: AppState) => AppState) => {
    setState((current) => fn(current));
  }, []);

  const resetDemo = useCallback(() => {
    const fresh = seedState();
    setState(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // In-memory reset already applied.
    }
  }, []);

  const value = useMemo<StoreValue>(
    () => ({ state, hydrated, setState, update, resetDemo }),
    [state, hydrated, update, resetDemo],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within <StoreProvider>.");
  return ctx;
}

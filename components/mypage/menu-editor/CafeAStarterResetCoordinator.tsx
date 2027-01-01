"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { CafeAStarterResetSnapshot } from "@/lib/cafe-a-starter-reset";

type CafeAStarterResetState = {
  snapshot: CafeAStarterResetSnapshot | null;
  resetVersion: number;
  resetKey: string | null;
  applySnapshot: (snapshot: CafeAStarterResetSnapshot) => void;
  clearSnapshot: () => void;
};

const CafeAStarterResetContext = createContext<CafeAStarterResetState | null>(null);

export function CafeAStarterResetProvider({ menuId, children }: { menuId: string; children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<CafeAStarterResetSnapshot | null>(null);
  const [resetVersion, setResetVersion] = useState(0);

  // Kept in memory only. The restored sample belongs to the unsaved 메뉴판 구성 drafts: once those are saved or
  // discarded it must go too, or the next save would describe rows that no longer exist.
  const applySnapshot = useCallback((nextSnapshot: CafeAStarterResetSnapshot) => {
    setSnapshot(nextSnapshot);
    setResetVersion((current) => current + 1);
  }, []);

  const clearSnapshot = useCallback(() => setSnapshot(null), []);

  const value = useMemo<CafeAStarterResetState>(
    () => ({
      snapshot,
      resetVersion,
      resetKey: snapshot ? `${menuId}:${resetVersion}` : null,
      applySnapshot,
      clearSnapshot,
    }),
    [applySnapshot, clearSnapshot, menuId, resetVersion, snapshot],
  );

  return <CafeAStarterResetContext.Provider value={value}>{children}</CafeAStarterResetContext.Provider>;
}

export function useCafeAStarterResetCoordinator() {
  return useContext(CafeAStarterResetContext);
}

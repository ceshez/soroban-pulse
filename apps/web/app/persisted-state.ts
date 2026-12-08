"use client";
import { useCallback, useEffect, useState } from "react";

// Keeps form inputs for the browser tab, so moving between pages does not
// erase pasted XDR. sessionStorage clears when the tab closes.
export function usePersistedState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(key);
      if (stored !== null) setValue(JSON.parse(stored) as T);
    } catch {
      // Storage unavailable or corrupt: keep the initial value.
    }
  }, [key]);
  const set = useCallback(
    (next: T | ((previous: T) => T)) => {
      setValue((previous) => {
        const resolved =
          typeof next === "function"
            ? (next as (previous: T) => T)(previous)
            : next;
        try {
          sessionStorage.setItem(key, JSON.stringify(resolved));
        } catch {
          // Storage unavailable: the value still lives in memory.
        }
        return resolved;
      });
    },
    [key],
  );
  return [value, set] as const;
}

"use client";

import { useCallback, useSyncExternalStore } from "react";

export type ThemePreference = "system" | "light" | "dark";

const STORAGE_KEY = "theme";
const listeners = new Set<() => void>();

function read(): ThemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // Depolama erişilemezse sistem temasına düş.
  }
  return "system";
}

function apply(theme: ThemePreference) {
  const root = document.documentElement;
  if (theme === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", theme);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Tema tercihini okur ve değiştirir. Tercih localStorage'da saklanır. */
export function useTheme() {
  const theme = useSyncExternalStore<ThemePreference>(
    subscribe,
    read,
    () => "system",
  );

  const setTheme = useCallback((next: ThemePreference) => {
    try {
      if (next === "system") localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Depolama yazılamazsa tercih yalnızca bu oturumda geçerli olur.
    }
    apply(next);
    listeners.forEach((l) => l());
  }, []);

  return { theme, setTheme };
}

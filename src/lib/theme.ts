import { useSyncExternalStore } from "react";

export type Theme = "dark" | "light";
const KEY = "solo-dev-hub:theme";

function read(): Theme {
  try {
    return localStorage.getItem(KEY) === "light" ? "light" : "dark"; // dark by default
  } catch {
    return "dark";
  }
}

let theme: Theme = read();
const listeners = new Set<() => void>();

function apply() {
  document.documentElement.classList.toggle("light", theme === "light");
  document.documentElement.classList.toggle("dark", theme === "dark");
}
apply();

export function setTheme(t: Theme) {
  theme = t;
  try {
    localStorage.setItem(KEY, t);
  } catch {
    /* ignore */
  }
  apply();
  listeners.forEach((l) => l());
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    () => theme,
  );
}

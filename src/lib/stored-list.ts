import { useMemo, useSyncExternalStore } from "react";

/** Anything unexpected in storage counts as an empty list. */
export function parseList(text: string): string[] {
  try {
    const list: unknown = JSON.parse(text);
    return Array.isArray(list) ? [...new Set(list.filter((item) => typeof item === "string"))] : [];
  } catch {
    return [];
  }
}

/** A list of tool names that stays in this browser and is the same in all its tabs. */
export function storedList(key: string) {
  const listeners = new Set<() => void>();
  /** Used when the browser blocks storage, so that the list works until the page is closed. */
  let memory = "[]";

  function read(): string {
    try {
      return localStorage.getItem(key) ?? memory;
    } catch {
      return memory;
    }
  }
  function subscribe(listener: () => void) {
    listeners.add(listener);
    // Fires when another tab changes the list.
    window.addEventListener("storage", listener);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", listener);
    };
  }
  return {
    change(next: (list: string[]) => string[]) {
      const list = next(parseList(read()));
      memory = JSON.stringify(list);
      try {
        if (list.length > 0) localStorage.setItem(key, memory);
        else localStorage.removeItem(key);
      } catch {
        // Kept in memory above.
      }
      listeners.forEach((listener) => listener());
    },
    /** Empty on the server. */
    useList(): string[] {
      const text = useSyncExternalStore(subscribe, read, () => "[]");
      return useMemo(() => parseList(text), [text]);
    },
  };
}

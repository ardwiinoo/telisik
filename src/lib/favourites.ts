import { useMemo, useSyncExternalStore } from "react";

const KEY = "telisik-favourites";
const listeners = new Set<() => void>();
/** Used when the browser blocks storage, so that stars work until the page is closed. */
let memory = "[]";

function read(): string {
  try {
    return localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

/** Anything unexpected in storage counts as no favourites. */
export function parseFavourites(text: string): string[] {
  try {
    const list: unknown = JSON.parse(text);
    return Array.isArray(list) ? [...new Set(list.filter((slug) => typeof slug === "string"))] : [];
  } catch {
    return [];
  }
}

export function toggleFavourite(slug: string) {
  const list = parseFavourites(read());
  memory = JSON.stringify(list.includes(slug) ? list.filter((other) => other !== slug) : [...list, slug]);
  try {
    localStorage.setItem(KEY, memory);
  } catch {
    // Kept in memory above.
  }
  listeners.forEach((listener) => listener());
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

/** Slugs of the starred tools, in the order they were starred. Empty on the server. */
export function useFavourites(): string[] {
  const text = useSyncExternalStore(subscribe, read, () => "[]");
  return useMemo(() => parseFavourites(text), [text]);
}

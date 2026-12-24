/** What a text tool shows for its input. Plain data, so the logic can be tested without a page. */
export type TextResult = {
  notice?: { tone?: "danger" | "accent" | "neutral"; title: string; text?: string };
  values?: { label: string; value: string }[];
  lists?: { title: string; /** One item, for screen readers. */ what: string; items: { value: string; note?: string }[] }[];
  /** Offered as a JSON file. */
  data?: unknown;
};

/** Input that cannot be converted. The message tells the user what is wrong with it. */
export class InputError extends Error {}

/** "a, b and 3 more", for naming what was left out. */
export function someOf(items: Iterable<string>, max = 8): string {
  const unique = [...new Set(items)];
  const shown = unique.slice(0, max).join(" ");
  return unique.length > max ? `${shown} and ${unique.length - max} more` : shown;
}

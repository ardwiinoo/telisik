export type Match = { text: string; position: number; groups: { name: string; value: string | null }[] };
export type Answer = { matches: Match[]; isCut: boolean } | { error: string };

export const MAX_MATCHES = 10_000;

/** Takes `/pattern/flags` or only a pattern. All matches are wanted, so `g` is always on. */
export function readPattern(input: string): { source: string; flags: string } {
  const [, source, flags] = /^\/([^]+)\/([a-z]*)$/.exec(input) ?? [null, input, ""];
  return { source, flags: flags.includes("g") ? flags : `${flags}g` };
}

/** Can take forever, so the page runs it in a worker that it can stop. */
export function findMatches(input: string, text: string): Answer {
  const { source, flags } = readPattern(input);
  let pattern: RegExp;
  try {
    pattern = new RegExp(source, flags);
  } catch (error) {
    return { error: (error as Error).message };
  }
  const matches: Match[] = [];
  for (const match of text.matchAll(pattern)) {
    if (matches.length === MAX_MATCHES) return { matches, isCut: true };
    const names = new Map(Object.entries(match.groups ?? {}));
    const numbered = match.slice(1).map((value, index) => ({ name: String(index + 1), value: value ?? null }));
    matches.push({
      text: match[0],
      position: match.index,
      groups: [...numbered, ...Array.from(names, ([name, value]) => ({ name, value: value ?? null }))],
    });
  }
  return { matches, isCut: false };
}

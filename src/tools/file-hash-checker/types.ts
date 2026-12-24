export type HashResult = { hash: string; checkedAt: string } & (
  | { status: "unknown" }
  | {
      status: "known";
      sha256: string;
      /** Engines that flag the file as malicious or suspicious. */
      flagged: number;
      /** Engines that gave an opinion. */
      engines: number;
      threat: string | null;
      type: string | null;
      analysedAt: string | null;
    }
);

const HASH = /^(?:[0-9a-f]{32}|[0-9a-f]{40}|[0-9a-f]{64})$/;
export function parseHash(input: string): string | null {
  const text = input.trim().toLowerCase();
  return HASH.test(text) ? text : null;
}
export const INVALID_HASH = "Paste an MD5, SHA-1 or SHA-256 hash: 32, 40 or 64 characters from 0 to 9 and a to f.";

import { ToolError } from "@/lib/tool-error";

const ENDPOINT = "https://api.pwnedpasswords.com/range/";
const TIMEOUT_MS = 10_000;

async function sha1(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}

/**
 * Returns how often the password appears in known breaches. Only the first 5 of
 * 40 hash characters are sent, and the match is made here.
 */
export async function countBreaches(
  password: string,
  signal?: AbortSignal,
  fetcher: typeof fetch = fetch,
): Promise<number> {
  const hash = await sha1(password);
  const [prefix, suffix] = [hash.slice(0, 5), hash.slice(5)];
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  let body: string;
  try {
    const response = await fetcher(ENDPOINT + prefix, {
      // Padding hides the number of real matches from anyone watching the network.
      headers: { "Add-Padding": "true" },
      referrerPolicy: "no-referrer",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!response.ok) throw new Error();
    body = await response.text();
    // Anything else, such as a login page of a public Wi-Fi, must not count as "not found".
    if (!/^[0-9A-F]{35}:\d+\s*$/m.test(body)) throw new Error();
  } catch {
    throw new ToolError(
      0,
      timeout.aborted ? "upstream_timeout" : "upstream_error",
      "The check could not be completed because Pwned Passwords did not answer. This says nothing about your password. Try again in a moment.",
    );
  }
  const line = body.split(/\r?\n/).find((entry) => entry.startsWith(`${suffix}:`));
  return line ? Number(line.slice(suffix.length + 1)) : 0;
}

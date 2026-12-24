type Header = { name: string; value: string };

export const METHODS = ["spf", "dkim", "dmarc"] as const;
export type Method = (typeof METHODS)[number];

export type Hop = {
  from: string | null;
  by: string | null;
  /** ISO time, or null when the step has no readable time. */
  time: string | null;
  /** Seconds since the previous step with a known time. Negative when server clocks disagree. */
  delaySeconds: number | null;
};

export type Analysis = {
  summary: { label: string; value: string }[];
  authentication: { reportedBy: string | null; results: Record<Method, string | null> };
  warnings: string[];
  route: Hop[];
};

const SUMMARY = ["From", "Reply-To", "Return-Path", "Subject", "Date", "Message-ID"];
const RECOGNISED = new Set(
  [...SUMMARY, "To", "Received", "Authentication-Results", "DKIM-Signature"].map((n) => n.toLowerCase()),
);

/** Returns null when the text does not look like email headers. */
export function analyzeHeaders(raw: string): Analysis | null {
  const headers = parseHeaders(raw);
  if (!headers.some((h) => RECOGNISED.has(h.name))) return null;
  const first = (name: string) => headers.find((h) => h.name === name.toLowerCase())?.value;

  const summary = SUMMARY.flatMap((label) => {
    const value = first(label);
    return value ? [{ label, value: decodeWords(value) }] : [];
  });
  const authentication = parseAuthentication(first("Authentication-Results"));
  const route = parseRoute(headers.filter((h) => h.name === "received").map((h) => h.value));
  const domains = {
    from: addressDomain(first("From")),
    replyTo: addressDomain(first("Reply-To")),
    returnPath: addressDomain(first("Return-Path")),
  };
  return { summary, authentication, warnings: findWarnings(authentication.results, domains), route };
}

function parseHeaders(raw: string): Header[] {
  const headers: Header[] = [];
  for (const line of raw.replace(/^\s*\n/, "").split(/\r?\n/)) {
    if (line.trim() === "") break; // The body starts after the first empty line.
    if (/^[ \t]/.test(line)) {
      const previous = headers.at(-1);
      if (previous) previous.value += ` ${line.trim()}`;
      continue;
    }
    const match = line.match(/^([!-9;-~]+):\s*(.*)$/);
    if (match) headers.push({ name: match[1].toLowerCase(), value: match[2].trim() });
  }
  return headers;
}

const WORD = String.raw`=\?[^?\s]+\?[bq]\?[^?\s]*\?=`;
const WORD_RUN = new RegExp(`${WORD}(?:\\s+${WORD})*`, "gi");

/** Decodes RFC 2047 words such as =?UTF-8?B?SGFsbw==?=. */
export function decodeWords(value: string): string {
  return value.replace(WORD_RUN, (run) => {
    const words = run.split(/\s+/).map((word) => word.slice(2, -2).split("?"));
    // One character can be split over two words, so bytes are joined before decoding.
    let text = "";
    for (let i = 0; i < words.length; ) {
      const charset = words[i][0].split("*")[0];
      const bytes: number[] = [];
      for (; i < words.length && words[i][0].split("*")[0] === charset; i++) {
        const decoded = wordBytes(words[i][1], words[i][2]);
        if (!decoded) return run;
        bytes.push(...decoded);
      }
      try {
        text += new TextDecoder(charset).decode(new Uint8Array(bytes));
      } catch {
        return run; // Unknown charset: the original is better than a wrong guess.
      }
    }
    return text;
  });
}

function wordBytes(encoding: string, text: string): number[] | null {
  if (encoding.toLowerCase() === "b") {
    try {
      return Array.from(atob(text), (c) => c.charCodeAt(0));
    } catch {
      return null;
    }
  }
  const plain = text
    .replace(/_/g, " ")
    .replace(/=([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  return Array.from(plain, (c) => c.charCodeAt(0) & 255);
}

function removeComments(value: string): string {
  let previous;
  do {
    previous = value;
    value = value.replace(/\([^()]*\)/g, " ");
  } while (value !== previous);
  return value;
}

function parseAuthentication(value: string | undefined): Analysis["authentication"] {
  const results: Record<Method, string | null> = { spf: null, dkim: null, dmarc: null };
  if (!value) return { reportedBy: null, results };

  const parts = removeComments(value).split(";").map((part) => part.trim());
  // Some servers leave out their own name and start with the first result.
  const reportedBy = parts[0].includes("=") ? null : parts[0].split(/\s/)[0] || null;
  for (const part of parts) {
    const match = part.match(/^(spf|dkim|dmarc)\s*=\s*([a-z]+)/i);
    if (!match) continue;
    const method = match[1].toLowerCase() as Method;
    const result = match[2].toLowerCase();
    // An email can carry several DKIM signatures. One that passes is enough.
    if (results[method] === null || result === "pass") results[method] = result;
  }
  return { reportedBy, results };
}

function addressDomain(value: string | undefined): string | null {
  if (!value) return null;
  // The display name can hold a fake address, so the last bracketed one counts.
  const bracketed = value.match(/<([^<>]*)>[^<>]*$/);
  const address = bracketed ? bracketed[1] : value;
  return address.match(/@([a-z0-9.-]+)\s*$/i)?.[1].toLowerCase() ?? null;
}

const related = (a: string, b: string) => a === b || a.endsWith(`.${b}`) || b.endsWith(`.${a}`);

function findWarnings(
  results: Record<Method, string | null>,
  { from, replyTo, returnPath }: Record<"from" | "replyTo" | "returnPath", string | null>,
): string[] {
  const warnings: string[] = [];
  if (results.dmarc === "fail")
    warnings.push("DMARC failed. The email could not be tied to the domain in From, which is common in forged emails.");
  if (results.spf === "fail" || results.spf === "softfail")
    warnings.push("SPF failed. The sending server is not on the list the domain allows. Forwarded emails can also cause this.");
  if (results.dkim === "fail")
    warnings.push("DKIM failed. The signature does not match, so the email may have been changed or forged.");
  if (from && replyTo && !related(from, replyTo))
    warnings.push(`Replies go to ${replyTo}, not to ${from}. Scammers use this to receive your answer.`);
  if (from && returnPath && !related(from, returnPath))
    warnings.push(`Return-Path uses ${returnPath}, not ${from}. Mailing services do this too, so weigh it with the other signs.`);
  return warnings;
}

function parseRoute(received: string[]): Hop[] {
  let previousTime: number | null = null;
  // Each server adds its line on top, so the oldest step is last.
  return received.reverse().map((value) => {
    const text = removeComments(value);
    const separator = text.lastIndexOf(";");
    const path = separator < 0 ? text : text.slice(0, separator);
    const time = separator < 0 ? NaN : Date.parse(text.slice(separator + 1).trim());
    const known = !Number.isNaN(time);
    const delaySeconds = known && previousTime !== null ? Math.round((time - previousTime) / 1000) : null;
    if (known) previousTime = time;
    return {
      from: path.match(/^\s*from\s+(\S+)/i)?.[1] ?? null,
      by: path.match(/(?:^|\s)by\s+(\S+)/i)?.[1] ?? null,
      time: known ? new Date(time).toISOString() : null,
      delaySeconds,
    };
  });
}

import type { IncomingHttpHeaders } from "node:http";
import type { Check, CookieProblem, Rating } from "./types";

const HALF_YEAR = 15_552_000;
const read = (headers: IncomingHttpHeaders, name: string) => {
  const value = headers[name];
  return (Array.isArray(value) ? value.join(", ") : value)?.trim() || null;
};

/** `plainUrl` is where the http version of the site ends, or null when it does not answer. */
export function rateHttps(url: string, plainUrl: string | null): Check {
  const name = "HTTPS";
  if (!url.startsWith("https:")) return { name, rating: "missing", value: url, advice: "Anyone on the same network can read and change this page. Turn on HTTPS." };
  if (plainUrl?.startsWith("http:"))
    return { name, rating: "weak", value: plainUrl, advice: "The site also works without encryption. Redirect http addresses to https." };
  return { name, rating: "good", value: null, advice: "The connection is encrypted." };
}

export function rateHsts(value: string | null, https: boolean): Check {
  const name = "Strict-Transport-Security";
  const make = (rating: Rating, advice: string): Check => ({ name, rating, value, advice });
  if (!value) return make("missing", "Tells browsers to always use HTTPS. Send max-age=31536000; includeSubDomains.");
  if (!https) return make("weak", "Browsers ignore this header when the page is not opened over HTTPS.");
  const seconds = Number(/max-age\s*=\s*"?(\d+)/i.exec(value)?.[1] ?? 0);
  if (seconds < HALF_YEAR) return make("weak", `It lasts only ${Math.floor(seconds / 86_400)} days. Use at least 180, better a year.`);
  return make("good", "Browsers always use HTTPS for this site.");
}

type Policy = Map<string, string[]>;
/** A site can send several policies, separated by commas. The browser applies all of them. */
export function parseCsp(value: string | null): Policy[] {
  return (value ?? "").split(",").map((policy) => {
    const directives: Policy = new Map();
    for (const part of policy.split(";")) {
      const [name, ...sources] = part.trim().toLowerCase().split(/\s+/);
      // Only the first of a repeated directive counts.
      if (name && !directives.has(name)) directives.set(name, sources);
    }
    return directives;
  }).filter((policy) => policy.size > 0);
}

function scriptProblem(policy: Policy): string | null {
  const sources = policy.get("script-src") ?? policy.get("default-src");
  if (!sources) return "It does not limit scripts. Add script-src.";
  const trusted = sources.some((source) => /^'(nonce-|sha(256|384|512)-)/.test(source));
  if (sources.includes("'unsafe-inline'") && !trusted) return "It allows inline scripts ('unsafe-inline'), so injected scripts still run. Use a nonce or hash.";
  // With 'strict-dynamic' and a nonce or hash, browsers ignore the list of hosts.
  if (trusted && sources.includes("'strict-dynamic'")) return null;
  const wide = sources.find((source) => ["*", "http:", "https:", "data:"].includes(source));
  return wide ? `It allows scripts from almost anywhere (${wide}).` : null;
}

export function rateCsp(value: string | null, reportOnly: string | null): Check {
  const name = "Content-Security-Policy";
  const policies = parseCsp(value);
  if (policies.length === 0)
    return reportOnly
      ? { name, rating: "weak", value: reportOnly, advice: "The policy is only reported, not enforced. Send it as Content-Security-Policy once the reports are clean." }
      : { name, rating: "missing", value: null, advice: "Limits which scripts may run, the best defence against injected scripts. Start with script-src 'self'." };
  // One strict policy is enough, because every policy must allow a script.
  const problems = policies.map(scriptProblem);
  if (problems.includes(null)) return { name, rating: "good", value, advice: "Only scripts the site trusts can run." };
  return { name, rating: "weak", value, advice: problems[0]! };
}

export function rateEmbedding(frameOptions: string | null, csp: string | null): Check {
  const name = "Protection against embedding";
  // Without any source, the directive means 'none'.
  const ancestors = parseCsp(csp).flatMap((policy) => {
    const sources = policy.get("frame-ancestors");
    return sources?.length === 0 ? ["'none'"] : (sources ?? []);
  });
  if (ancestors.length > 0) {
    const value = `frame-ancestors ${ancestors.join(" ")}`;
    return ancestors.some((source) => ["*", "http:", "https:"].includes(source))
      ? { name, rating: "weak", value, advice: "Any site may embed this page. List only the sites that need to." }
      : { name, rating: "good", value, advice: "Other sites cannot embed this page to trick visitors into clicking." };
  }
  const value = frameOptions && `X-Frame-Options: ${frameOptions}`;
  if (!frameOptions) return { name, rating: "missing", value: null, advice: "Other sites can embed this page and trick visitors into clicking. Send frame-ancestors 'self' in the policy." };
  return /^(deny|sameorigin)$/i.test(frameOptions)
    ? { name, rating: "good", value, advice: "Other sites cannot embed this page to trick visitors into clicking." }
    : { name, rating: "weak", value, advice: "Browsers ignore this value. Use DENY or SAMEORIGIN." };
}

export function rateSniffing(value: string | null): Check {
  const name = "X-Content-Type-Options";
  if (!value) return { name, rating: "missing", value, advice: "Stops browsers from guessing file types, which can turn an upload into a script. Send nosniff." };
  return value.toLowerCase() === "nosniff"
    ? { name, rating: "good", value, advice: "Browsers do not guess file types." }
    : { name, rating: "weak", value, advice: "The only valid value is nosniff." };
}

const REFERRER_GOOD = ["no-referrer", "same-origin", "strict-origin", "strict-origin-when-cross-origin", "origin", "origin-when-cross-origin"];
const REFERRER_WEAK = ["unsafe-url", "no-referrer-when-downgrade"];
export function rateReferrer(value: string | null): Check {
  const name = "Referrer-Policy";
  if (!value) return { name, rating: "missing", value, advice: "Current browsers have a safe default, older ones send the full address to other sites. Send strict-origin-when-cross-origin." };
  // Browsers use the last value they know.
  const used = value.toLowerCase().split(",").map((part) => part.trim()).findLast((part) => [...REFERRER_GOOD, ...REFERRER_WEAK].includes(part));
  return used && REFERRER_GOOD.includes(used)
    ? { name, rating: "good", value, advice: "Other sites do not get the full address of this page." }
    : { name, rating: "weak", value, advice: "Other sites can get the full address of this page. Use strict-origin-when-cross-origin." };
}

export function ratePermissions(value: string | null): Check {
  const name = "Permissions-Policy";
  return value
    ? { name, rating: "good", value, advice: "The site limits features such as the camera or location." }
    : { name, rating: "missing", value, advice: "Turns off features the site does not use, such as the camera. Send camera=(), microphone=(), geolocation=()." };
}

export function rateHeaders(headers: IncomingHttpHeaders, url: string, plainUrl: string | null): Check[] {
  const csp = read(headers, "content-security-policy");
  return [
    rateHttps(url, plainUrl),
    rateHsts(read(headers, "strict-transport-security"), url.startsWith("https:")),
    rateCsp(csp, read(headers, "content-security-policy-report-only")),
    rateEmbedding(read(headers, "x-frame-options"), csp),
    rateSniffing(read(headers, "x-content-type-options")),
    rateReferrer(read(headers, "referrer-policy")),
    ratePermissions(read(headers, "permissions-policy")),
  ];
}

/** Names only. A cookie value can be a login. */
export function checkCookies(setCookie: string[] = []): CookieProblem[] {
  return setCookie.flatMap((cookie) => {
    const [pair, ...attributes] = cookie.split(";");
    const present = new Set(attributes.map((attribute) => attribute.split("=")[0].trim().toLowerCase()));
    const missing = ["Secure", "HttpOnly", "SameSite"].filter((attribute) => !present.has(attribute.toLowerCase()));
    const name = pair.includes("=") ? pair.slice(0, pair.indexOf("=")).trim() : "";
    return missing.length > 0 ? [{ name: name || "(no name)", missing }] : [];
  });
}

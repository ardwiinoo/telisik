export type TimeClaim = { name: "exp" | "nbf" | "iat"; label: string; time: Date | null };
export type DecodedToken = {
  /** Formatted from the original text, so large numbers keep every digit. */
  header: string;
  payload: string;
  algorithm: string | null;
  times: TimeClaim[];
  validity: "expired" | "not_yet_valid" | "in_period" | "no_expiry";
};
export type DecodeResult = { ok: true; token: DecodedToken } | { ok: false; message: string };

const TIME_LABELS = { iat: "Issued", nbf: "Valid from", exp: "Expires" } as const;

export function decodeJwt(input: string, now: number): DecodeResult {
  const parts = input.trim().replace(/^Bearer\s+/i, "").split(".");
  if (parts.length === 5) return fail("This token is encrypted (JWE). Its contents cannot be read without the key.");
  if (parts.length !== 3)
    return fail(`A token has three parts separated by dots. This text has ${parts.length}. Check that you copied all of it.`);

  const header = decodePart(parts[0]);
  if (!header) return fail("The first part (header) is not valid Base64URL-encoded JSON.");
  const payload = decodePart(parts[1]);
  if (!payload) return fail("The second part (payload) is not valid Base64URL-encoded JSON.");

  const seconds = (name: string) =>
    typeof payload.json[name] === "number" ? (payload.json[name] as number) : null;
  const times = (["iat", "nbf", "exp"] as const).flatMap((name): TimeClaim[] => {
    if (!(name in payload.json)) return [];
    const time = new Date((seconds(name) ?? NaN) * 1000);
    return [{ name, label: TIME_LABELS[name], time: Number.isNaN(time.getTime()) ? null : time }];
  });

  const [exp, nbf] = [seconds("exp"), seconds("nbf")];
  let validity: DecodedToken["validity"] = exp === null ? "no_expiry" : "in_period";
  if (nbf !== null && nbf * 1000 > now) validity = "not_yet_valid";
  if (exp !== null && exp * 1000 <= now) validity = "expired";

  const algorithm = typeof header.json.alg === "string" ? header.json.alg : null;
  return {
    ok: true,
    token: { header: formatJson(header.text), payload: formatJson(payload.text), algorithm, times, validity },
  };
}

const fail = (message: string): DecodeResult => ({ ok: false, message });

function decodePart(part: string): { text: string; json: Record<string, unknown> } | null {
  if (!/^[\w-]+=*$/.test(part)) return null;
  try {
    const binary = atob(part.replace(/=+$/, "").replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const json: unknown = JSON.parse(text);
    if (typeof json !== "object" || json === null || Array.isArray(json)) return null;
    return { text, json: json as Record<string, unknown> };
  } catch {
    return null;
  }
}

/** Indents valid JSON without touching its values. */
export function formatJson(json: string): string {
  const tokens = json.match(/"(?:[^"\\]|\\.)*"|[{}[\],:]|[^\s{}[\],:"]+/g) ?? [];
  let depth = 0;
  let output = "";
  const newline = () => `\n${"  ".repeat(depth)}`;
  tokens.forEach((token, i) => {
    if (token === "{" || token === "[") {
      depth++;
      output += token;
      if (!/^[}\]]$/.test(tokens[i + 1])) output += newline();
    } else if (token === "}" || token === "]") {
      depth--;
      output += /^[{[]$/.test(tokens[i - 1]) ? token : newline() + token;
    } else if (token === ",") output += token + newline();
    else output += token === ":" ? ": " : token;
  });
  return output;
}

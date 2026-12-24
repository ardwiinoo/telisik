// Browsers turn international names into xn-- names, but offer no way back (RFC 3492).

const BASE = 36, T_MIN = 1, T_MAX = 26, SKEW = 38, DAMP = 700, FIRST_BIAS = 72, FIRST_CODE = 128;

function adapt(delta: number, count: number, isFirst: boolean): number {
  delta = isFirst ? Math.floor(delta / DAMP) : delta >> 1;
  delta += Math.floor(delta / count);
  let k = 0;
  for (; delta > ((BASE - T_MIN) * T_MAX) >> 1; k += BASE) delta = Math.floor(delta / (BASE - T_MIN));
  return k + Math.floor(((BASE - T_MIN + 1) * delta) / (delta + SKEW));
}

/** Decodes one part of a domain name that starts with `xn--`, or returns null when it is damaged. */
export function decodeLabel(label: string): string | null {
  const text = label.toLowerCase().replace(/^xn--/, "");
  const split = text.lastIndexOf("-");
  const output = Array.from(text.slice(0, Math.max(split, 0)), (char) => char.charCodeAt(0));
  let code = FIRST_CODE, index = 0, bias = FIRST_BIAS;
  for (let at = split + 1; at < text.length; ) {
    const before = index;
    for (let weight = 1, k = BASE; ; k += BASE) {
      const digit = "abcdefghijklmnopqrstuvwxyz0123456789".indexOf(text[at++] ?? "?");
      if (digit < 0) return null;
      index += digit * weight;
      const threshold = Math.min(Math.max(k - bias, T_MIN), T_MAX);
      if (digit < threshold) break;
      weight *= BASE - threshold;
    }
    bias = adapt(index - before, output.length + 1, before === 0);
    code += Math.floor(index / (output.length + 1));
    index %= output.length + 1;
    if (code > 0x10ffff) return null;
    output.splice(index++, 0, code);
  }
  return String.fromCodePoint(...output);
}

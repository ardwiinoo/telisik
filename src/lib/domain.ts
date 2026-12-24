const LABEL = /^(?!-)[a-z0-9_-]{1,63}(?<!-)$/;

/**
 * Takes a domain name or URL and returns the hostname in ASCII lowercase, or null
 * when it is not a public-style domain name. Works in the browser and on the server.
 */
export function parseDomain(input: string): string | null {
  const text = input.trim();
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(text);
  if (!text || /\s/.test(text) || (!hasScheme && text.includes("@"))) return null;

  let host: string;
  try {
    // http: gives every input the same hostname rules, including IDN to ASCII.
    host = new URL(hasScheme ? text.replace(/^[^:]+:/, "http:") : `http://${text}`).hostname;
  } catch {
    return null;
  }
  host = host.replace(/\.$/, "");

  const labels = host.split(".");
  const isName =
    labels.length >= 2 &&
    host.length <= 253 &&
    labels.every((label) => LABEL.test(label)) &&
    !/^\d+$/.test(labels.at(-1)!);
  return isName ? host : null;
}

export const INVALID_DOMAIN = "Enter a domain name, such as example.com.";

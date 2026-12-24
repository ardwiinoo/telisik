const IPV4 = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.|$)){4}$/;

/** Returns an IP address in its normal form, or null when the text is not one. */
export function parseIp(input: string): string | null {
  const text = input.trim();
  if (IPV4.test(text) && !text.endsWith(".")) return text.split(".").map(Number).join(".");
  if (text.includes(":") && /^[0-9a-f:.]+$/i.test(text) && URL.canParse(`http://[${text}]`))
    return new URL(`http://[${text}]`).hostname.slice(1, -1);
  return null;
}

export function parseIpv4(input: string): string | null {
  const ip = parseIp(input);
  return ip?.includes(":") ? null : ip;
}

export const INVALID_IPV4 = "Enter an IPv4 address, such as 8.8.8.8. Most email blocklists do not cover IPv6.";
export const INVALID_IP = "Enter an IP address, such as 1.1.1.1.";

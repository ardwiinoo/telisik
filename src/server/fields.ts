import { z } from "zod";
import { INVALID_DOMAIN, parseDomain } from "@/lib/domain";
import { INVALID_IP, parseIp } from "@/lib/ip";
import { INVALID_URL, parseWebUrl } from "@/lib/web-url";

/** A text field that is checked and normalised by the same parser as in the browser. */
export const parsedField = (parse: (input: string) => string | null, message: string) =>
  z.string(message).transform((input, ctx) => {
    const value = parse(input);
    if (value !== null) return value;
    ctx.addIssue({ code: "custom", message });
    return z.NEVER;
  });

export const domainField = parsedField(parseDomain, INVALID_DOMAIN);
export const ipField = parsedField(parseIp, INVALID_IP);
export const urlField = parsedField(parseWebUrl, INVALID_URL);

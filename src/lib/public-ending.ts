import { parse } from "tldts";

/** Tells a domain from words with a dot between them, such as "gaji.Kami" or "error.message". */
export const hasPublicEnding = (host: string) => parse(host).isIcann === true;

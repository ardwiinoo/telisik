import type { IncomingHttpHeaders } from "node:http";
import { safeFetch } from "@/server/safe-fetch";
import { SIGNATURES } from "./signatures";
import type { Technology, TechResult } from "./types";

const MAX_BYTES = 1_000_000;
const MAX_EVIDENCE = 120;

const shorten = (text: string) => {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > MAX_EVIDENCE ? `${line.slice(0, MAX_EVIDENCE - 1)}…` : line;
};

/** Picks out the short parts of a page that name software, so patterns never run over all of it. */
function readPage(html: string) {
  const pick = (pattern: RegExp, max: number) => [...html.matchAll(pattern).take(max)].map((match) => match[1]);
  const metas = pick(/<meta\s([^<>]{1,500})>/gi, 300);
  return {
    generators: metas
      .filter((tag) => /\bname=["']?generator\b/i.test(tag))
      .flatMap((tag) => /\bcontent=(?:"([^"]*)"|'([^']*)'|(\S+))/i.exec(tag)?.slice(1).filter(Boolean) ?? []),
    files: pick(/\b(?:src|href)=["']?([^"'\s<>]{1,500})/gi, 5_000),
  };
}

export function detect(headers: IncomingHttpHeaders, html: string): Technology[] {
  const { "set-cookie": setCookie = [], ...rest } = headers;
  const lines = Object.entries(rest).map(([name, value]) => `${name}: ${value}`);
  const cookies = setCookie.map((cookie) => cookie.split("=")[0].trim());

  const { generators, files } = readPage(html);
  const search = (pattern: RegExp | undefined, texts: string[], label: string) => {
    const text = pattern && texts.find((candidate) => pattern.test(candidate));
    return text === undefined ? [] : [{ version: pattern!.exec(text)?.[1], evidence: `${label} ${text}` }];
  };

  return SIGNATURES.flatMap(({ name, category, header, cookie, generator, file, html: pattern }) => {
    const inPage = pattern?.exec(html);
    const found = [
      ...search(header, lines, "Header"),
      ...search(generator, generators, "Page names its generator:"),
      ...search(file, files, "File"),
      ...(inPage ? [{ version: inPage[1], evidence: `Page contains ${inPage[0]}` }] : []),
      // The value is left out, because it can be a login.
      ...search(cookie, cookies, "Cookie"),
    ];
    if (found.length === 0) return [];
    const best = found.find((match) => match.version) ?? found[0];
    return [{ name, category, version: best.version?.replace(/\.+$/, "") || null, evidence: shorten(best.evidence) }];
  });
}

export async function detectTechnology(asked: string, fetcher: typeof safeFetch = safeFetch): Promise<TechResult> {
  const { url, status, headers, body, truncated } = await fetcher(asked, { maxBytes: MAX_BYTES });
  return { asked, url, status, checkedAt: new Date().toISOString(), technologies: detect(headers, body.toString("utf8")), truncated };
}

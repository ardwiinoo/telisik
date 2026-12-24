import { decodeEntities, findTags, readAttributes } from "@/lib/html";
import { makeReport } from "@/lib/report";
import { safeFetch, SafeFetchError } from "@/server/safe-fetch";
import type { PreviewReport } from "./types";

const MAX_PAGE = 1_000_000;
const MAX_IMAGE = 2_000_000;

const IMAGE_TYPES: [type: string, test: (bytes: Buffer) => boolean][] = [
  ["image/png", (bytes) => bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))],
  ["image/jpeg", (bytes) => bytes.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex"))],
  ["image/gif", (bytes) => bytes.subarray(0, 4).toString("latin1") === "GIF8"],
  ["image/webp", (bytes) => bytes.subarray(0, 4).toString("latin1") === "RIFF" && bytes.subarray(8, 12).toString("latin1") === "WEBP"],
];

/** The text of a page in the character set it names, UTF-8 when it names none. */
export function decodePage(body: Buffer, contentType = ""): string {
  const start = body.subarray(0, 2_048).toString("latin1");
  const label = /charset=["']?([\w-]+)/i.exec(contentType)?.[1] ?? /<meta[^>]{0,200}charset=["']?([\w-]+)/i.exec(start)?.[1] ?? "utf-8";
  try {
    return new TextDecoder(label).decode(body);
  } catch {
    return body.toString("utf8");
  }
}

export function readTags(page: string) {
  const metas = new Map<string, string>();
  let title: string | null = null;
  let canonical: string | null = null;
  for (const { name, tag, text } of findTags(page, ["meta", "title", "link"])) {
    if (name === "title") {
      title ??= decodeEntities(text).replace(/\s+/g, " ").trim() || null;
      continue;
    }
    const attributes = readAttributes(tag);
    if (name === "link") {
      if (attributes.get("rel")?.toLowerCase() === "canonical") canonical ??= attributes.get("href") ?? null;
      continue;
    }
    const key = (attributes.get("property") ?? attributes.get("name") ?? "").toLowerCase();
    const content = attributes.get("content")?.replace(/\s+/g, " ").trim();
    if (key && content && !metas.has(key)) metas.set(key, content);
  }
  return { metas, title, canonical };
}

async function loadImage(address: string, page: string, fetcher: typeof safeFetch): Promise<{ image: string | null; imageProblem: string | null }> {
  const problem = (imageProblem: string) => ({ image: null, imageProblem });
  if (!URL.canParse(address, page)) return problem("The address of the image is not valid.");
  try {
    const { status, body, truncated } = await fetcher(new URL(address, page).href, { maxBytes: MAX_IMAGE, headers: { accept: "image/*" } });
    if (status >= 400) return problem(`The image answers with an error (${status}).`);
    if (truncated) return problem("The image is larger than 2 MB. Some apps leave out images of that size, and it is not shown here.");
    const type = IMAGE_TYPES.find(([, test]) => test(body))?.[0];
    if (!type) return problem("The image is not a PNG, JPEG, GIF or WebP file, so most apps do not show it.");
    return { image: `data:${type};base64,${body.toString("base64")}`, imageProblem: null };
  } catch (error) {
    if (error instanceof SafeFetchError) return problem(`The image could not be loaded. ${error.message}`);
    throw error;
  }
}

export async function previewLink(asked: string, fetcher: typeof safeFetch = safeFetch): Promise<PreviewReport> {
  const { url, status, body, headers } = await fetcher(asked, { maxBytes: MAX_PAGE });
  const { metas, title: pageTitle, canonical } = readTags(decodePage(body, headers["content-type"]));
  const get = (...names: string[]) => names.map((name) => metas.get(name)).find(Boolean) ?? null;

  const title = get("og:title", "twitter:title") ?? pageTitle;
  const description = get("og:description", "twitter:description", "description");
  const address = get("og:image", "og:image:url", "og:image:secure_url", "twitter:image", "twitter:image:src");
  const loaded = address ? await loadImage(address, url, fetcher) : { image: null, imageProblem: "The page names no image." };

  const remarks: string[] = [];
  if (!metas.has("og:title")) remarks.push(pageTitle ? "og:title is missing. Apps fall back to the title of the page." : "The page has no title at all. Add <title> and og:title.");
  if (!metas.has("og:description")) remarks.push(description ? "og:description is missing. Some apps then show no description." : "There is no description. Add a meta description and og:description.");
  if (!address) remarks.push("og:image is missing. A link with an image gets noticed more. 1200 by 630 pixels works everywhere.");
  else if (!/^https?:\/\//i.test(address)) remarks.push("The address of the image is not complete. Many apps need one that starts with https://.");
  else if (address.startsWith("http:")) remarks.push("The image uses http. Some apps only load images over https.");
  if (address && !metas.has("twitter:card")) remarks.push("twitter:card is missing. With summary_large_image, X shows the image large.");
  if (pageTitle && pageTitle.length > 60) remarks.push(`The title has ${pageTitle.length} characters. Google cuts off most titles after about 60.`);
  if (/\bnoindex\b/i.test(`${get("robots", "googlebot") ?? ""} ${headers["x-robots-tag"] ?? ""}`)) remarks.push("The page asks search engines to leave it out (noindex).");

  const show = (name: string) => ({ value: metas.get(name)!, tag: name });
  return {
    ...makeReport(url, {
      notice: status >= 400
        ? { tone: "danger", title: `The site answered with an error (${status})`, text: "The preview below is of the error page. The site may block automatic visits, and then apps get no preview either." }
        : title && description && loaded.image
          ? { tone: "accent", title: "The link has a complete preview" }
          : { tone: "neutral", title: "The preview is not complete", text: "Apps show what is there, or only the bare link." },
      remarks,
      rows: [
        { label: "Page title", value: pageTitle ?? "none" },
        ...(canonical ? [{ label: "Canonical address", value: canonical }] : []),
      ],
      lists: [{ title: "Tags", what: "tag", items: [...metas.keys()].filter((name) => /^(og:|twitter:|article:|fb:|description$|robots$|googlebot$|author$|keywords$)/.test(name)).slice(0, 60).map(show) }],
    }),
    preview: { site: get("og:site_name") ?? new URL(url).hostname, title, description, imageAlt: get("og:image:alt", "twitter:image:alt"), ...loaded },
  };
}

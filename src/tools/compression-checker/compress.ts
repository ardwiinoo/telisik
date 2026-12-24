import { formatBytes } from "@/lib/format";
import { makeReport, type Report } from "@/lib/report";
import { safeFetch, SafeFetchError, type SafeResponse } from "@/server/safe-fetch";

const MAX_BYTES = 5_000_000;
/** Below this, compressing saves nothing worth the work. */
const SMALL = 1_400;
const METHODS = [
  { code: "gzip", name: "gzip" },
  { code: "br", name: "Brotli" },
  { code: "zstd", name: "Zstandard" },
] as const;

const encodingOf = ({ headers }: SafeResponse) => headers["content-encoding"]?.trim().toLowerCase() || "identity";

export async function checkCompression(asked: string, fetcher: typeof safeFetch = safeFetch): Promise<Report> {
  const ask = (address: string, encoding: string) => fetcher(address, { maxBytes: MAX_BYTES, decompress: false, headers: { "accept-encoding": encoding } });
  const plain = await ask(asked, "identity");
  const answers = await Promise.all(METHODS.map(({ code }) => ask(plain.url, code).catch((error) => {
    if (error instanceof SafeFetchError) return null;
    throw error;
  })));

  const size = plain.body.length;
  const isPlain = encodingOf(plain) === "identity";
  const results = METHODS.map(({ code, name }, index) => {
    const answer = answers[index];
    const used = answer !== null && encodingOf(answer) === code;
    return { name, failed: answer === null, bytes: used ? answer.body.length : null, truncated: answer?.truncated ?? false };
  });
  const best = results.filter(({ bytes, truncated }) => bytes !== null && !truncated).sort((a, b) => a.bytes! - b.bytes!)[0];
  const share = (bytes: number) => Math.round((1 - bytes / size) * 100);
  const canCompare = isPlain && !plain.truncated && size > 0;
  const type = String(plain.headers["content-type"] ?? "").split(";")[0].toLowerCase();
  const isPacked = /^(image\/(?!svg|bmp|x-icon|vnd)|video\/|audio\/|font\/woff|application\/(zip|gzip|pdf|octet-stream))/.test(type);

  const remarks: string[] = [];
  if (best && results[1].bytes === null && !results[1].failed) remarks.push("Brotli is not offered. It makes text about 15 to 20% smaller than gzip, and every current browser knows it.");
  const vary = String(answers.find((answer) => answer && encodingOf(answer) !== "identity")?.headers.vary ?? "").toLowerCase();
  if (best && !/accept-encoding|\*/.test(vary)) remarks.push("Vary: Accept-Encoding is missing. A cache in between can hand a compressed page to a visitor who cannot read it.");
  if (!isPlain) remarks.push("The site sends the page compressed even to visitors who do not ask for it, so nothing can be compared.");
  if (plain.truncated) remarks.push("The page is larger than 5 MB, so its full size was not measured.");
  if (plain.status >= 400) remarks.push(`The site answered with an error (${plain.status}), so this is the size of the error page.`);

  return makeReport(plain.url, {
    notice: best
      ? { tone: "accent", title: canCompare && best.bytes! < size ? `Compression saves ${share(best.bytes!)}%` : "Compression is on", text: canCompare ? `${best.name} turns ${formatBytes(size)} into ${formatBytes(best.bytes!)}.` : undefined }
      : isPacked
        ? { tone: "accent", title: "This file needs no compression", text: `Files of the type ${type} are compressed already.` }
        : size < SMALL && isPlain
          ? { tone: "accent", title: "Too small to compress", text: `The page has only ${formatBytes(size)}, which fits in one packet anyway.` }
          : { tone: "danger", title: "Compression is off", text: `The page is always sent in full${plain.truncated ? "" : `, ${formatBytes(size)}`}. Turn on gzip or Brotli on the server: text usually shrinks by 70% or more.` },
    rows: [
      { label: "Not compressed", value: isPlain ? `${plain.truncated ? "more than " : ""}${formatBytes(size)}` : "not offered" },
      ...results.map(({ name, bytes, failed, truncated }) => ({
        label: name,
        value: failed ? "could not be checked" : bytes === null ? "not offered" : truncated ? `more than ${formatBytes(bytes)}` : `${formatBytes(bytes)}${canCompare && bytes < size ? `, ${share(bytes)}% smaller` : ""}`,
      })),
    ],
    remarks,
  });
}

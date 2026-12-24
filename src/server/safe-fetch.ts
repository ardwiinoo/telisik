import { lookup as dnsLookup } from "node:dns/promises";
import http, { type IncomingHttpHeaders, type IncomingMessage } from "node:http";
import https from "node:https";
import { isIP, type LookupFunction } from "node:net";
import { pipeline, type Duplex, type Readable } from "node:stream";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import { ToolError } from "@/lib/tool-error";
import { isPublicIp } from "./public-ip";

export type Hop = { url: string; status: number };
/** Milliseconds per step of one request. Null for steps that were not needed, such as TLS for http. */
export type Timings = { dns: number | null; connect: number; tls: number | null; wait: number; download: number };
export type SafeResponse = {
  /** Final address, after redirects. */
  url: string;
  status: number;
  headers: IncomingHttpHeaders;
  /** Empty unless `maxBytes` was given. */
  body: Buffer;
  /** The body was longer than `maxBytes` and was cut off. */
  truncated: boolean;
  /** Every address opened, in order. The last one is the final address. */
  hops: Hop[];
  /** Of the last request only. */
  timings: Timings;
};
type Options = {
  /** Largest body to read, after decompression. Without it the body is not read at all. */
  maxBytes?: number;
  /** Limit for the whole chain, redirects included. */
  timeoutMs?: number;
  maxRedirects?: number;
  /** Off returns the first answer as it is, even when it is a redirect. */
  followRedirects?: boolean;
  /** Stops the request early, for example when the user leaves. */
  signal?: AbortSignal;
  headers?: Record<string, string>;
  /** Off returns the body as it was sent, so `maxBytes` counts compressed bytes. */
  decompress?: boolean;
  /** Called for every address opened, redirects included. */
  onAnswer?: (answer: { url: string; status: number; headers: IncomingHttpHeaders }) => void;
};

type Resolved = { address: string; family: number };
/** What may be contacted. Replaced only in tests, which need a server on the local machine. */
export type Policy = {
  resolve: (host: string) => Promise<Resolved[]>;
  isAllowedAddress: (address: string) => boolean;
  isAllowedPort: (port: number) => boolean;
};
export const PUBLIC_WEB: Policy = {
  resolve: (host) => dnsLookup(host, { all: true }),
  isAllowedAddress: isPublicIp,
  isAllowedPort: (port) => port === 80 || port === 443,
};

/** A request that was refused or failed, with the steps that did work. */
export class SafeFetchError extends ToolError {
  constructor(
    status: number,
    code: string,
    message: string,
    readonly hops: Hop[] = [],
    /** The address that was refused or failed. */
    readonly url = "",
  ) {
    super(status, code, message);
  }
}

const HEADERS = {
  "user-agent": "Mozilla/5.0 (compatible; LinkChecker/1.0)",
  accept: "text/html,application/xhtml+xml,*/*;q=0.8",
  "accept-language": "en",
  "accept-encoding": "gzip, deflate, br",
};
const REDIRECTS = new Set([301, 302, 303, 307, 308]);

/**
 * Opens an address that came from a user. This is the only allowed way to do so:
 * it refuses anything that is not a public web address, at the first request and
 * at every redirect, and limits time and size.
 */
export async function safeFetch(
  input: string,
  { maxBytes = 0, timeoutMs = 10_000, maxRedirects = 10, followRedirects = true, signal: stop, headers, decompress: unpack = true, onAnswer }: Options = {},
  policy: Policy = PUBLIC_WEB,
): Promise<SafeResponse> {
  const timeout = AbortSignal.timeout(timeoutMs);
  const signal = stop ? AbortSignal.any([timeout, stop]) : timeout;
  const hops: Hop[] = [];
  let address = input;
  try {
    for (;;) {
      const url = checkUrl(address, policy);
      const { response, timings } = await open(url, { ...HEADERS, ...headers }, policy, signal);
      const status = response.statusCode ?? 0;
      hops.push({ url: address = url.href, status });
      onAnswer?.({ url: url.href, status, headers: response.headers });

      const { location } = response.headers;
      if (followRedirects && REDIRECTS.has(status) && location) {
        response.destroy();
        if (hops.length > maxRedirects)
          throw new SafeFetchError(502, "too_many_redirects", `The site redirected more than ${maxRedirects} times, so checking stopped.`);
        address = URL.canParse(location, url) ? new URL(location, url).href : location;
        continue;
      }
      const answeredAt = performance.now();
      const { body, truncated } = await readBody(response, maxBytes, unpack);
      return {
        url: url.href, status, headers: response.headers, body, truncated, hops,
        timings: { ...timings, download: performance.now() - answeredAt },
      };
    }
  } catch (error) {
    const { status, code, message } = explain(error, signal);
    throw new SafeFetchError(status, code, message, hops, address);
  }
}

function checkUrl(address: string, policy: Policy): URL {
  if (!URL.canParse(address)) throw new ToolError(400, "invalid_url", "This is not a valid web address.");
  const url = new URL(address);
  if (url.protocol !== "http:" && url.protocol !== "https:")
    throw new ToolError(400, "blocked_scheme", "Only http and https addresses can be opened.");
  if (!policy.isAllowedPort(Number(url.port || (url.protocol === "https:" ? 443 : 80))))
    throw new ToolError(400, "blocked_port", "Only addresses on the standard web ports, 80 and 443, can be opened.");

  // Hosts written as an IP address never reach the DNS check in `open`. The URL parser
  // has already turned forms such as 0x7f.1 or 2130706433 into a normal address.
  const host = hostOf(url);
  // Names without a dot only exist inside a network. Refusing them here also hides which ones do.
  if (isIP(host) ? !policy.isAllowedAddress(host) : !host.includes(".")) throw privateAddress();
  return url;
}

const hostOf = (url: URL) => url.hostname.replace(/^\[|\]$/g, "");
export const privateAddress = () =>
  new ToolError(400, "blocked_address", "This address is inside a private network, so it was not opened.");

/**
 * Looks a name up and refuses it when any of its addresses is not allowed. Node connects to
 * exactly what this returns, so DNS cannot answer differently between the check and the connection.
 */
export const checkedLookup = (policy: Policy): LookupFunction =>
  (host, options, callback) => {
    policy.resolve(host).then(
      (found) => {
        if (found.length === 0) return callback(Object.assign(new Error(), { code: "ENOTFOUND" }), "");
        if (!found.every(({ address }) => policy.isAllowedAddress(address))) return callback(privateAddress(), "");
        if (options.all) callback(null, found);
        else callback(null, found[0].address, found[0].family);
      },
      (error) => callback(error, ""),
    );
  };

function open(url: URL, headers: Record<string, string>, policy: Policy, signal: AbortSignal) {
  const startedAt = performance.now();
  let foundAt: number | null = null, connectedAt = startedAt, securedAt: number | null = null;
  const check = checkedLookup(policy);
  const lookup: LookupFunction = (host, options, callback) =>
    check(host, options, (...found) => {
      foundAt = performance.now();
      callback(...found);
    });
  return new Promise<{ response: IncomingMessage; timings: Omit<Timings, "download"> }>((resolve, reject) => {
    // The URL is taken apart by hand: passing it whole would also send its user name and password.
    const request = (url.protocol === "https:" ? https : http).request({
      hostname: hostOf(url),
      port: url.port || undefined,
      path: url.pathname + url.search,
      headers,
      lookup,
      signal,
      agent: false,
      maxHeaderSize: 65_536,
    });
    request.on("socket", (socket) => {
      socket.once("connect", () => (connectedAt = performance.now()));
      socket.once("secureConnect", () => (securedAt = performance.now()));
    });
    request.on("response", (response) => {
      const timings = {
        dns: foundAt && foundAt - startedAt,
        connect: connectedAt - (foundAt ?? startedAt),
        tls: securedAt && securedAt - connectedAt,
        wait: performance.now() - (securedAt ?? connectedAt),
      };
      resolve({ response, timings });
    });
    request.on("error", reject).end();
  });
}

async function readBody(response: IncomingMessage, maxBytes: number, unpack: boolean) {
  const chunks: Buffer[] = [];
  let size = 0;
  if (maxBytes > 0) {
    for await (const chunk of (unpack ? decompress(response) : response) as AsyncIterable<Buffer>) {
      chunks.push(chunk);
      size += chunk.length;
      if (size > maxBytes) break;
    }
  }
  response.destroy();
  return { body: Buffer.concat(chunks).subarray(0, maxBytes), truncated: size > maxBytes };
}

function decompress(response: IncomingMessage): Readable {
  const decoders: Record<string, () => Duplex> = { gzip: createGunzip, "x-gzip": createGunzip, deflate: createInflate, br: createBrotliDecompress };
  const decoder = decoders[response.headers["content-encoding"]?.toLowerCase() ?? ""]?.();
  if (!decoder) return response;
  // Errors reach the reader through the decoder, so the callback has nothing to do.
  pipeline(response, decoder, () => {});
  return decoder;
}

/** Turns any failure into a message for the user. The original can contain the address, so it is dropped. */
export function explain(error: unknown, signal: AbortSignal): ToolError {
  if (error instanceof ToolError) return error;
  if (signal.aborted) return new ToolError(504, "site_timeout", "The site took too long to answer.");
  const code = String((error as { code?: unknown }).code ?? "");
  if (code === "ENOTFOUND" || code === "ENODATA")
    return new ToolError(502, "host_not_found", "No site was found at this address. Check the spelling.");
  if (code === "EAI_AGAIN") return new ToolError(502, "dns_failed", "The address could not be looked up. Try again in a moment.");
  if (/CERT|SELF_SIGNED|ISSUER|SIGNATURE/.test(code))
    return new ToolError(502, "invalid_certificate", "The site's security certificate is not valid, so it was not opened.");
  if (/^(ERR_SSL|EPROTO)/.test(code))
    return new ToolError(502, "tls_failed", "A secure connection to the site could not be made.");
  return new ToolError(502, "site_unreachable", "The site did not accept the connection or gave an unreadable answer.");
}

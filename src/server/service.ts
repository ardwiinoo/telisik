import type { ServiceId } from "@/lib/services";
import { ToolError } from "@/lib/tool-error";
import { track } from "./status";

type Options = RequestInit & {
  /** Name shown to the user. */
  service: string;
  timeoutMs?: number;
  maxBytes?: number;
  /** Error statuses that carry an answer, such as 404 for "unknown". */
  expect?: number[];
  /** Replaces the message for 429, for services with a daily quota. */
  quotaMessage?: string;
  /** Lets the outcome count as the status of this service. For services with a quota, which are not checked otherwise. */
  statusOf?: ServiceId;
};

/** Asks a fixed third party for JSON. Never use it for an address that came from a user: that is what safeFetch is for. */
export function askService(url: string, { statusOf, ...options }: Options, fetcher: typeof fetch = fetch) {
  // A test with its own fetcher says nothing about the real service.
  return statusOf && fetcher === fetch ? track(statusOf, () => ask(url, options, fetcher)) : ask(url, options, fetcher);
}

async function ask(
  url: string,
  { service, timeoutMs = 10_000, maxBytes = 5_000_000, expect = [], quotaMessage, ...init }: Omit<Options, "statusOf">,
  fetcher: typeof fetch,
): Promise<{ status: number; body: unknown }> {
  const signal = AbortSignal.timeout(timeoutMs);
  const broken = () => new ToolError(502, "upstream_error", `${service} is having problems. Try again in a moment.`);
  let response: Response;
  let text: string;
  try {
    response = await fetcher(url, { cache: "no-store", ...init, signal });
    text = await readText(response, maxBytes);
  } catch (error) {
    if (error instanceof ToolError) throw error;
    if (signal.aborted) throw new ToolError(504, "upstream_timeout", `${service} took too long to answer. Try again in a moment.`);
    throw broken();
  }

  const { status, ok } = response;
  if (!ok && !expect.includes(status)) {
    if (status === 429)
      throw new ToolError(503, "upstream_rate_limited", quotaMessage ?? `${service} is limiting our requests. Wait a minute, then try again.`);
    if (status === 401 || status === 403)
      throw new ToolError(503, "upstream_denied", `Telisik's access to ${service} is not working. This is a problem on our side.`);
    throw broken();
  }
  try {
    return { status, body: JSON.parse(text) };
  } catch {
    // Some services answer an expected error with an empty or HTML page.
    if (!ok) return { status, body: null };
    throw broken();
  }
}

async function readText(response: Response, maxBytes: number): Promise<string> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of (response.body ?? []) as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.byteLength;
    if (size > maxBytes) throw new ToolError(502, "upstream_too_large", "The answer is too large to process. Try something more specific.");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

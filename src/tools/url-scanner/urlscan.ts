import { z } from "zod";
import { ToolError } from "@/lib/tool-error";
import { askService } from "@/server/service";
import type { ScanProgress, ScanStarted } from "./types";

const SERVICE = { service: "urlscan.io", statusOf: "urlscan" as const, quotaMessage: "The scan quota that all Telisik users share is used up for now. Try again later." };
const API = "https://urlscan.io/api/v1";

const startedSchema = z.object({ uuid: z.uuid() });
const text = z.union([z.string(), z.number()]).nullish().catch(null).transform((value) => (value === null || value === undefined || value === "" ? null : String(value)));
const strings = z.array(z.string()).catch([]);
const resultSchema = z.object({
  page: z.object({ url: z.string(), title: text, status: text, server: text, ip: text, country: text }),
  task: z.object({ screenshotURL: text }),
  verdicts: z.object({ overall: z.object({ score: z.number().catch(0), malicious: z.boolean(), brands: strings, categories: strings }) }),
});

export async function startScan(url: string, key: string, fetcher: typeof fetch = fetch): Promise<ScanStarted> {
  const { status, body } = await askService(`${API}/scan`, {
    ...SERVICE,
    method: "POST",
    headers: { "api-key": key, "content-type": "application/json" },
    // Unlisted: not on the public site or in its search. Never change this to public.
    body: JSON.stringify({ url, visibility: "unlisted" }),
    expect: [400],
  }, fetcher);
  if (status === 400)
    throw new ToolError(422, "scan_refused", "urlscan.io did not accept this link. Check that the address exists. It also refuses some well-known sites.");
  const started = startedSchema.safeParse(body);
  if (!started.success) throw new ToolError(502, "upstream_error", "urlscan.io is having problems. Try again in a moment.");
  return { scanId: started.data.uuid };
}

export async function readScan(scanId: string, key: string, fetcher: typeof fetch = fetch): Promise<ScanProgress> {
  const { status, body } = await askService(`${API}/result/${scanId}/`, { ...SERVICE, headers: { "api-key": key }, maxBytes: 30_000_000, expect: [404] }, fetcher);
  if (status === 404) return { status: "pending" };
  const parsed = resultSchema.safeParse(body);
  if (!parsed.success) throw new ToolError(502, "upstream_error", "urlscan.io is having problems. Try again in a moment.");
  const { page, task, verdicts: { overall } } = parsed.data;
  return {
    status: "done",
    report: { ...page, ...overall, screenshotUrl: task.screenshotURL?.startsWith("https://urlscan.io/") ? task.screenshotURL : null },
  };
}

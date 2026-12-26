import type { ServiceId } from "@/lib/services";
import { ToolError } from "@/lib/tool-error";
import { askDns } from "@/tools/dns-lookup/doh";
import { askService } from "./service";
import { recentlyChecked, track } from "./status";

const TIMEOUT_MS = 20_000;
const SKIP_IF_CHECKED_WITHIN_MINUTES = 4;

const json = (service: string, url: string) => () => askService(url, { service, timeoutMs: TIMEOUT_MS });

async function hasRecords(name: string, type: "A" | "TXT") {
  if ((await askDns(name, type)).records.length === 0) throw new Error("no records");
}

/** One small request about fixed public data for each service without a quota. */
export const PROBES: Partial<Record<ServiceId, () => Promise<unknown>>> = {
  "cloudflare-dns": () => hasRecords("example.com", "A"),
  "team-cymru": () => hasRecords("AS3333.asn.cymru.com", "TXT"),
  "registry-com": json("The registry", "https://rdap.verisign.com/com/v1/domain/example.com"),
  "registry-id": json("The registry", "https://rdap.pandi.id/rdap/domain/pandi.id"),
  "crt-sh": json("crt.sh", "https://crt.sh/?q=example.com&output=json&deduplicate=Y"),
  internetdb: json("Shodan InternetDB", "https://internetdb.shodan.io/1.1.1.1"),
  ripestat: json("RIPEstat", "https://stat.ripe.net/data/announced-prefixes/data.json?resource=AS3333"),
  hstspreload: json("hstspreload.org", "https://hstspreload.org/api/v2/status?domain=example.com"),
  wayback: json("The Wayback Machine", "https://web.archive.org/cdx/search/cdx?url=example.com&output=json&limit=1"),
  tiktok: json("TikTok", "https://www.tiktok.com/oembed?url=https%3A%2F%2Fwww.tiktok.com%2F%40tiktok"),
  "pwned-passwords": async () => {
    // It answers in plain text. The five characters are the usual example, not a password of anyone.
    const response = await fetch("https://api.pwnedpasswords.com/range/21BD1", { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok || !(await response.text()).includes(":")) throw new Error("unexpected answer");
  },
};

/** One failure is often a hiccup, so a service is only called down after a second one. The extra time makes it slow. */
async function twice(probe: () => Promise<unknown>, pauseMs: number) {
  try {
    await probe();
  } catch (error) {
    // Asking again is no way to treat a service that asks for fewer requests.
    if (error instanceof ToolError && error.code === "upstream_rate_limited") throw error;
    await new Promise((resolve) => setTimeout(resolve, pauseMs));
    await probe();
  }
}

export async function checkServices(probes = PROBES, pauseMs = 3_000) {
  try {
    const recent = await recentlyChecked(SKIP_IF_CHECKED_WITHIN_MINUTES);
    const due = Object.entries(probes).filter(([id]) => !recent.includes(id));
    await Promise.allSettled(due.map(([id, probe]) => track(id as ServiceId, () => twice(probe, pauseMs))));
  } catch {
    console.error("[status] checks failed, retrying at the next interval");
  }
}

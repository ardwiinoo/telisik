import { getDomain, parse } from "tldts";
import { z } from "zod";
import { ToolError } from "@/lib/tool-error";
import { cached } from "@/server/cache";
import { safeFetch } from "@/server/safe-fetch";
import { askService } from "@/server/service";
import type { Registration, RegistryAnswer } from "./types";

const DAY = 86_400;
/** The .id registry sometimes leaves a request hanging, while a new one is answered at once. */
const TIMEOUT_MS = 8_000;
const ATTEMPTS = 2;
/** Pairs of domain endings and the addresses of the registry that runs them (RFC 9224). */
const bootstrapSchema = z.object({ services: z.array(z.tuple([z.array(z.string()), z.array(z.string())])) });
type Services = z.infer<typeof bootstrapSchema>["services"];

const loadServices = () =>
  cached("whois-registries", "dns", DAY, async () => {
    const { body } = await askService("https://data.iana.org/rdap/dns.json", { service: "IANA" });
    return bootstrapSchema.parse(body).services;
  });

/** Registries differ in what they send. Anything unexpected counts as absent. */
const text = z.string().nullable().catch(null);
const list = <T extends z.ZodType>(item: T) => z.array(item.nullable().catch(null)).catch([]);
const domainSchema = z.object({
  objectClassName: z.literal("domain"),
  status: list(z.string()),
  events: list(z.object({ eventAction: z.string(), eventDate: z.string() })),
  nameservers: list(z.object({ ldhName: z.string() })),
  entities: list(z.object({ roles: list(z.string()), handle: text, vcardArray: z.tuple([z.string(), z.array(z.array(z.unknown()))]).nullable().catch(null) })),
  secureDNS: z.object({ delegationSigned: z.boolean() }).nullable().catch(null),
});

/** The registry for the longest matching ending, preferring https. */
export function findRegistry(services: Services, domain: string): string | null {
  const labels = domain.split(".");
  for (let i = 1; i < labels.length; i++) {
    const ending = labels.slice(i).join(".");
    const urls = services.find(([endings]) => endings.includes(ending))?.[1];
    if (urls?.length) return (urls.find((url) => url.startsWith("https:")) ?? urls[0]).replace(/\/*$/, "/");
  }
  return null;
}

export function readRegistration(body: unknown): Registration {
  const data = domainSchema.parse(body);
  const date = (action: string) => {
    const value = data.events.find((event) => event?.eventAction === action)?.eventDate;
    return value && !Number.isNaN(Date.parse(value)) ? value : null;
  };
  const registrar = data.entities.find((entity) => entity?.roles.includes("registrar"));
  const name = registrar?.vcardArray?.[1].find(([field]) => field === "fn")?.[3];
  return {
    registrar: (typeof name === "string" && name.trim()) || registrar?.handle || null,
    registeredAt: date("registration"),
    expiresAt: date("expiration"),
    changedAt: date("last changed"),
    states: [...new Set(data.status.filter((state) => state !== null))],
    nameservers: data.nameservers.flatMap((server) => (server ? [server.ldhName.toLowerCase().replace(/\.$/, "")] : [])),
    dnssec: data.secureDNS?.delegationSigned ?? null,
  };
}

/** The part of a name that someone registered: `example.co.id` for `www.example.co.id`. */
export function registeredPart(name: string): string {
  const { isIcann, publicSuffix } = parse(name);
  if (!isIcann) throw new ToolError(400, "unknown_ending", `.${publicSuffix ?? name} is not a public domain ending. Check the spelling.`);
  const domain = getDomain(name);
  if (!domain) throw new ToolError(400, "invalid_input", `${name} is a domain ending. Add the name in front of it.`);
  return domain;
}

export async function askRegistry(domain: string, services: () => Promise<Services> = loadServices, fetcher = safeFetch): Promise<RegistryAnswer> {
  const registry = findRegistry(await services(), domain);
  const checkedAt = new Date().toISOString();
  if (!registry) return { status: "no_rdap", domain, checkedAt, ending: domain.split(".").at(-1)! };

  const isTimeout = (error: unknown) => error instanceof ToolError && error.code === "site_timeout";
  const ask = (attempt = 1): ReturnType<typeof safeFetch> =>
    // Registries may redirect, and their addresses come from a file we do not control.
    fetcher(`${registry}domain/${domain}`, { maxBytes: 1_000_000, timeoutMs: TIMEOUT_MS, headers: { accept: "application/rdap+json, application/json" } }).catch((error) => {
      if (isTimeout(error) && attempt < ATTEMPTS) return ask(attempt + 1);
      throw error;
    });

  let response;
  try {
    response = await ask();
  } catch (error) {
    if (isTimeout(error))
      throw new ToolError(504, "upstream_timeout", "The registry for this ending took too long to answer. Try again in a moment.");
    throw broken();
  }
  if (response.status === 404) return { status: "not_registered", domain, checkedAt };
  if (response.status === 429)
    throw new ToolError(503, "upstream_rate_limited", "The registry for this ending is limiting our requests. Wait a minute, then try again.");
  if (response.status !== 200) throw broken();
  try {
    return { status: "found", domain, checkedAt, registration: readRegistration(JSON.parse(response.body.toString("utf8"))) };
  } catch {
    throw broken();
  }
}

const broken = () => new ToolError(502, "upstream_error", "The registry for this ending is having problems. Try again in a moment.");

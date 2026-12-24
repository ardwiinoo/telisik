import type { LookupType } from "./doh";

type Answer = string[] | "missing" | "refused" | "failed";
const NUMBER: Record<LookupType, number> = { A: 1, NS: 2, CNAME: 5, SOA: 6, PTR: 12, MX: 15, TXT: 16, AAAA: 28, DS: 43, DNSKEY: 48, CAA: 257 };

/**
 * For tests: a DNS service that knows only this zone, with keys such as "MX example.com".
 * Other names exist without records. `validated` lists the names with valid signatures.
 */
export function fakeDns(zone: Partial<Record<`${LookupType} ${string}`, Answer>>, { validated = [] as string[], refusedUnlessSkipped = false } = {}) {
  return (async (address: string) => {
    const query = new URL(address).searchParams;
    const [name, type] = [query.get("name")!, query.get("type") as LookupType];
    const answer = zone[`${type} ${name}`] ?? [];
    if (answer === "failed") return new Response("", { status: 500 });
    if (answer === "refused" || (refusedUnlessSkipped && !query.has("cd"))) return Response.json({ Status: 2 });
    if (answer === "missing") return Response.json({ Status: 3 });
    return Response.json({ Status: 0, AD: validated.includes(name), Answer: answer.map((data) => ({ type: NUMBER[type], TTL: 300, data })) });
  }) as unknown as typeof fetch;
}

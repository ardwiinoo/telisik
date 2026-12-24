import assert from "node:assert/strict";
import { test } from "node:test";
import { askDns, decodeTxt, lookupDns, queryDns } from "./doh";
import type { RecordType } from "./types";

type Reply = { status?: number; body?: unknown };
const empty: Reply = { body: { Status: 0 } };

/** Answers by record type, with an empty success for the rest. */
const stub = (replies: Partial<Record<RecordType, Reply>>, fallback = empty) =>
  (async (url: string) => {
    const type = new URL(url).searchParams.get("type") as RecordType;
    const { status = 200, body = {} } = replies[type] ?? fallback;
    return Response.json(body, { status });
  }) as unknown as typeof fetch;

async function found(fetcher: typeof fetch) {
  const result = await lookupDns("example.com", fetcher);
  assert.equal(result.status, "found");
  assert.ok(result.status === "found");
  return Object.fromEntries(result.groups.map((g) => [g.type, g]));
}

test("groups records by type and keeps empty types", async () => {
  const groups = await found(
    stub({
      A: { body: { Status: 0, Answer: [{ type: 1, TTL: 300, data: "192.0.2.1" }] } },
      MX: { body: { Status: 0, Answer: [{ type: 15, TTL: 60, data: "10 mail.example.com." }] } },
    }),
  );
  assert.deepEqual(groups.A.records, [{ value: "192.0.2.1", ttl: 300 }]);
  assert.deepEqual(groups.MX.records, [{ value: "10 mail.example.com.", ttl: 60 }]);
  assert.deepEqual(groups.CAA, { type: "CAA", status: "ok", records: [] });
});

test("leaves the CNAME chain out of A", async () => {
  const chain = [
    { type: 5, TTL: 60, data: "target.example.net." },
    { type: 1, TTL: 60, data: "192.0.2.1" },
  ];
  const groups = await found(stub({ A: { body: { Status: 0, Answer: chain } } }));
  assert.deepEqual(groups.A.records, [{ value: "192.0.2.1", ttl: 60 }]);
});

test("reports a missing domain", async () => {
  const result = await lookupDns("nope.example", stub({}, { body: { Status: 3 } }));
  assert.equal(result.status, "not_found");
});

test("an alias to a missing target still exists", async () => {
  const alias = { Status: 3, Answer: [{ type: 5, TTL: 60, data: "gone.example." }] };
  const groups = await found(stub({}, { body: alias }));
  assert.equal(groups.CNAME.records.length, 1);
  assert.equal(groups.A.records.length, 0);
});

test("marks only the failed types", async () => {
  const groups = await found(
    stub({ TXT: { status: 500 }, NS: { body: { Status: 2 } }, MX: { body: { nonsense: true } } }),
  );
  assert.deepEqual(
    Object.values(groups).filter((g) => g.status === "failed").map((g) => g.type),
    ["MX", "NS", "TXT"],
  );
});

test("names the cause when everything fails", async () => {
  await assert.rejects(lookupDns("example.com", stub({}, { status: 500 })), { code: "upstream_error" });
  await assert.rejects(lookupDns("example.com", stub({}, { status: 429 })), { code: "upstream_rate_limited" });
});

test("gives up at the time limit", async () => {
  const hang = ((_: string, init: RequestInit) =>
    new Promise((_resolve, reject) => {
      const keepAlive = setTimeout(() => {}, 5_000);
      init.signal!.addEventListener("abort", () => {
        clearTimeout(keepAlive);
        reject(init.signal!.reason);
      });
    })) as unknown as typeof fetch;
  await assert.rejects(lookupDns("example.com", hang, 30), { code: "upstream_timeout" });
});

test("joins and unescapes TXT strings", () => {
  assert.equal(decodeTxt('"v=spf1 " "-all"'), "v=spf1 -all");
  assert.equal(decodeTxt('"a \\"b\\" c"'), 'a "b" c');
  assert.equal(decodeTxt("plain"), "plain");
});

test("asks another resolver, with or without validation", async () => {
  let asked = "";
  const fetcher = (async (url: string) => {
    asked = url;
    return Response.json({ Status: 0, AD: true, Answer: [{ type: 43, TTL: 60, data: "1 13 2 AB" }] });
  }) as unknown as typeof fetch;
  const outcome = await queryDns("example.com", "DS", AbortSignal.timeout(100), fetcher, { resolver: "https://dns.example/x", skipValidation: true });
  assert.equal(asked, "https://dns.example/x?name=example.com&type=DS&cd=1");
  assert.deepEqual(outcome, { records: [{ value: "1 13 2 AB", ttl: 60 }], missing: false, validated: true });
});

test("tells a broken domain from a broken service", async () => {
  await assert.rejects(askDns("example.com", "A", stub({}, { body: { Status: 2 } })), { code: "dns_broken" });
  await assert.rejects(askDns("example.com", "A", stub({}, { status: 500 })), { code: "upstream_error" });
});

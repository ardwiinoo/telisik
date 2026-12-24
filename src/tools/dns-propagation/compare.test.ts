import assert from "node:assert/strict";
import { test } from "node:test";
import { comparePropagation, RESOLVERS } from "./compare";

/** One answer per service, in the order of the list. */
const services = (answers: (string[] | "failed" | "missing")[], ttl = 60, type = 1) =>
  (async (address: string) => {
    const answer = answers[RESOLVERS.findIndex(([, resolver]) => address.startsWith(resolver))];
    if (answer === "failed") return new Response("", { status: 400 });
    return Response.json(answer === "missing" ? { Status: 3 } : { Status: 0, Answer: answer.map((data) => ({ type, TTL: ttl, data })) });
  }) as unknown as typeof fetch;

test("order and spelling are not differences", async () => {
  const [a, b] = [["10 A.example.", "20 b.example."], ["20 b.example", "10  a.example"]];
  const result = await comparePropagation("example.com", "MX", services([a, b, a, b, a, b], 60, 15));
  assert.equal(result.status, "agree");
  assert.deepEqual(result.answers[1].records, ["10 a.example", "20 b.example"]);
});

test("marks the service with an old answer", async () => {
  const [now, old] = [["192.0.2.2"], ["192.0.2.1"]];
  const result = await comparePropagation("example.com", "A", services([now, now, old, now, now, now], 900));
  assert.equal(result.status, "differ");
  assert.deepEqual(result.answers.filter(({ isCommon }) => !isCommon).map(({ resolver, ttl }) => [resolver, ttl]), [["AdGuard", 900]]);
});

test("a service without answer does not count as different", async () => {
  const now = ["192.0.2.2"];
  const result = await comparePropagation("example.com", "A", services([now, now, now, now, now, "failed"]));
  assert.equal(result.status, "agree");
  assert.equal(result.answers[5].records, null);
});

test("some know the name and some do not", async () => {
  const now = ["192.0.2.2"];
  assert.equal((await comparePropagation("new.example.com", "A", services([now, now, now, "missing", now, now]))).status, "differ");
  assert.equal((await comparePropagation("nope.example", "A", services(Array(6).fill("missing")))).status, "not_found");
  await assert.rejects(comparePropagation("example.com", "A", services(Array(6).fill("failed"))), { code: "upstream_error" });
});

import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { collectNames, findSubdomains } from "./crtsh";

const rows = [
  { name_value: "www.example.com\n*.example.com\nother.org", not_before: "2024-01-01T00:00:00" },
  { name_value: "WWW.example.com\n*.example.com\nexample.com", not_before: "2026-01-01T00:00:00" },
  { name_value: "a.b.example.com\nadmin@mail.example.com\nnotexample.com\n<b>.example.com", not_before: "2025-01-01T00:00:00" },
];
const reply = (...answers: [number, unknown][]) =>
  mock.fn(async () => {
    const [status, body] = answers.length > 1 ? answers.shift()! : answers[0];
    return new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
  }) as unknown as typeof fetch & { mock: { callCount(): number } };

test("keeps each name under the domain once, with its newest certificate", () => {
  assert.deepEqual(collectNames(rows, "example.com"), [
    { name: "*.example.com", newestCertificate: "2026-01-01T00:00:00Z" },
    { name: "a.b.example.com", newestCertificate: "2025-01-01T00:00:00Z" },
    { name: "www.example.com", newestCertificate: "2026-01-01T00:00:00Z" },
  ]);
});

test("shortens very long lists and says how many there were", async () => {
  const names = Array.from({ length: 6_000 }, (_, i) => `h${i}.example.com`).join("\n");
  const result = await findSubdomains("example.com", reply([200, [{ name_value: names, not_before: "2026-01-01T00:00:00" }]]));
  assert.equal(result.total, 6_000);
  assert.equal(result.names.length, 5_000);
});

test("tries again once, then says crt.sh is overloaded", async () => {
  const recovers = reply([502, "<html>"], [200, rows]);
  assert.equal((await findSubdomains("example.com", recovers, 1)).total, 3);
  const down = reply([502, "<html>"]);
  await assert.rejects(findSubdomains("example.com", down, 1), { code: "upstream_error", message: /overloaded/ });
  assert.equal(down.mock.callCount(), 2);
  const limited = reply([429, ""]);
  await assert.rejects(findSubdomains("example.com", limited, 1), { code: "upstream_rate_limited" });
  assert.equal(limited.mock.callCount(), 1);
  await assert.rejects(findSubdomains("example.com", reply([200, { odd: true }]), 1), { code: "upstream_error" });
});

test("an empty list is an answer", async () => {
  assert.equal((await findSubdomains("example.com", reply([200, []]), 1)).total, 0);
});

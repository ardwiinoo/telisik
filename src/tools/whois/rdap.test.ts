import assert from "node:assert/strict";
import { test } from "node:test";
import { SafeFetchError, type SafeResponse } from "@/server/safe-fetch";
import { askRegistry, findRegistry, readRegistration, registeredPart } from "./rdap";
import { ageText } from "./types";

const services: [string[], string[]][] = [
  [["id"], ["https://rdap.pandi.test/rdap/"]],
  [["com", "net"], ["http://old.test/v1", "https://verisign.test/v1"]],
];
// Shortened from a real answer of the .id registry.
const answer = {
  objectClassName: "domain",
  ldhName: "EXAMPLE.CO.ID",
  nameservers: [{ ldhName: "NS1.EXAMPLE.NET." }],
  secureDNS: { delegationSigned: false },
  entities: [{ roles: ["registrar"], vcardArray: ["vcard", [["version", {}, "text", "4.0"], ["fn", {}, "text", "PT Demo"], ["adr", { cc: "ID" }, "text", ["", "Street"]]]] }],
  events: [{ eventAction: "registration", eventDate: "2022-11-27T12:48:41Z" }, { eventAction: "expiration", eventDate: "2027-11-27T23:59:59Z" }],
  status: ["active", "active"],
};
const reply = (status: number, body: unknown = {}) => async () => ({ status, body: Buffer.from(JSON.stringify(body)) }) as SafeResponse;
const ask = (fetcher: Parameters<typeof askRegistry>[2], domain = "example.co.id") => askRegistry(domain, async () => services, fetcher);

test("finds the registry by ending and prefers https", () => {
  assert.equal(findRegistry(services, "example.co.id"), "https://rdap.pandi.test/rdap/");
  assert.equal(findRegistry(services, "example.com"), "https://verisign.test/v1/");
  assert.equal(findRegistry(services, "example.io"), null);
});

test("reads a registration and leaves out what is missing", async () => {
  let asked = "";
  const result = await ask(async (url) => {
    asked = url;
    return reply(200, answer)();
  });
  assert.equal(asked, "https://rdap.pandi.test/rdap/domain/example.co.id");
  assert.ok(result.status === "found");
  assert.deepEqual(result.registration, {
    registrar: "PT Demo", registeredAt: "2022-11-27T12:48:41Z", expiresAt: "2027-11-27T23:59:59Z", changedAt: null,
    states: ["active"], nameservers: ["ns1.example.net"], dnssec: false,
  });
  assert.deepEqual(readRegistration({ objectClassName: "domain", events: [{ eventAction: "registration", eventDate: "soon" }, 7], entities: "x" }), {
    registrar: null, registeredAt: null, expiresAt: null, changedAt: null, states: [], nameservers: [], dnssec: null,
  });
});

test("tells unregistered, unsupported and failing apart", async () => {
  assert.equal((await ask(reply(404))).status, "not_registered");
  const unsupported = await ask(reply(200), "example.io");
  assert.ok(unsupported.status === "no_rdap" && unsupported.ending === "io");
  await assert.rejects(ask(reply(500)), { code: "upstream_error" });
  await assert.rejects(ask(reply(200, { objectClassName: "error" })), { code: "upstream_error" });
  await assert.rejects(ask(reply(429)), { code: "upstream_rate_limited" });
  await assert.rejects(ask(() => Promise.reject(new SafeFetchError(504, "site_timeout", ""))), { code: "upstream_timeout" });
  await assert.rejects(ask(() => Promise.reject(new SafeFetchError(400, "blocked_address", ""))), { code: "upstream_error" });
});

test("asks again when the registry leaves a request hanging, but only once", async () => {
  let calls = 0;
  const hang = () => Promise.reject(new SafeFetchError(504, "site_timeout", ""));
  assert.equal((await ask(() => (++calls === 1 ? hang() : reply(200, answer)()))).status, "found");
  assert.equal(calls, 2);
  calls = 0;
  await assert.rejects(ask(() => (calls++, hang())), { code: "upstream_timeout" });
  assert.equal(calls, 2);
});

test("reduces a name to its registered part", () => {
  assert.equal(registeredPart("www.shop.example.co.id"), "example.co.id");
  assert.equal(registeredPart("example.com"), "example.com");
  assert.equal(registeredPart("me.github.io"), "github.io");
  assert.throws(() => registeredPart("co.id"), { code: "invalid_input" });
  assert.throws(() => registeredPart("server.internal"), { code: "unknown_ending" });
});

test("writes ages in words", () => {
  assert.deepEqual([1, 45, 100, 800, 11_000].map(ageText), ["1 day", "45 days", "3 months", "2 years", "30 years"]);
});

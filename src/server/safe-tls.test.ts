import assert from "node:assert/strict";
import { createServer, type AddressInfo } from "node:net";
import { test } from "node:test";
import type { Policy } from "./safe-fetch";
import { readTls } from "./safe-tls";

const policyFor = (address: string, allowed: string): Policy => ({
  resolve: async () => [{ address, family: 4 }],
  isAllowedAddress: (candidate) => candidate === allowed,
  isAllowedPort: () => true,
});

test("refuses private addresses without contacting them", async () => {
  let hits = 0;
  const internal = createServer(() => hits++).listen(0, "127.0.0.2");
  await new Promise((done) => internal.once("listening", done));
  const { port } = internal.address() as AddressInfo;
  try {
    for (const host of ["127.0.0.2", "localhost", "::1", "169.254.169.254"]) await assert.rejects(readTls(host, { port }), { code: "blocked_address" });
    await assert.rejects(readTls("internal.test", { port }, policyFor("127.0.0.2", "127.0.0.1")), { code: "blocked_address" });
    assert.equal(hits, 0);
  } finally {
    internal.close();
  }
});

test("explains a server that does not speak TLS, or says nothing", async () => {
  const site = createServer((socket) => void socket.on("error", () => {}).once("data", (hello) => hello.length && socket.end("HTTP/1.1 400 Bad Request\r\n\r\n"))).listen(0, "127.0.0.1");
  const silent = createServer((socket) => void socket.on("error", () => {})).listen(0, "127.0.0.1");
  await Promise.all([site, silent].map((server) => server.listening || new Promise((done) => server.once("listening", done))));
  const policy = policyFor("127.0.0.1", "127.0.0.1");
  try {
    await assert.rejects(readTls("public.test", { port: (site.address() as AddressInfo).port }, policy), { code: "tls_failed" });
    await assert.rejects(readTls("public.test", { port: (silent.address() as AddressInfo).port, timeoutMs: 100 }, policy), { code: "site_timeout" });
  } finally {
    site.close();
    silent.close();
  }
});

import assert from "node:assert/strict";
import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, test } from "node:test";
import { gzipSync } from "node:zlib";
import { isPublicIp } from "./public-ip";
import { safeFetch, SafeFetchError, type Policy } from "./safe-fetch";

// "public.test" is a real server on 127.0.0.1, the only local address the test policy allows.
// The "internal" server listens on 127.0.0.2, which must never be contacted.
const HOSTS: Record<string, string[]> = {
  "public.test": ["127.0.0.1"],
  "internal.test": ["127.0.0.2"],
  "mixed.test": ["127.0.0.1", "127.0.0.2"],
  "mapped.test": ["::ffff:127.0.0.1"],
};
const policy: Policy = {
  resolve: async (host) => (HOSTS[host] ?? []).map((address) => ({ address, family: address.includes(":") ? 6 : 4 })),
  isAllowedAddress: (address) => address === "127.0.0.1" || isPublicIp(address),
  isAllowedPort: () => true,
};

let site: Server, internal: Server, base: string, internalPort: number;
let handler: RequestListener;
let internalHits = 0;
const listen = (server: Server, host: string) =>
  new Promise<number>((done) => server.listen(0, host, () => done((server.address() as AddressInfo).port)));

before(async () => {
  site = createServer((request, response) => handler(request, response));
  internal = createServer((_, response) => {
    internalHits++;
    response.end("internal");
  });
  internal.on("connection", () => internalHits++);
  base = `http://public.test:${await listen(site, "127.0.0.1")}`;
  internalPort = await listen(internal, "127.0.0.2");
});
beforeEach(() => (internalHits = 0));
after(() => {
  site.closeAllConnections();
  site.close();
  internal.close();
});

const redirectTo = (location: string): RequestListener => (_, response) => response.writeHead(302, { location }).end();
const get = (path = "/", options = {}) => safeFetch(base + path, options, policy);
const rejects = (promise: Promise<unknown>, code: string) => assert.rejects(promise, { code });

test("knows public from private addresses", () => {
  for (const ip of ["1.1.1.1", "172.15.0.1", "172.32.0.1", "100.63.0.1", "2606:4700:4700::1111", "2001:4860:4860::8888"])
    assert.ok(isPublicIp(ip), ip);
  for (const ip of [
    "0.0.0.0", "10.1.2.3", "100.64.0.1", "127.0.0.1", "127.9.9.9", "169.254.169.254", "172.16.0.1", "172.31.255.255",
    "192.168.1.1", "198.18.0.1", "224.0.0.1", "255.255.255.255", "::", "::1", "::ffff:10.0.0.1", "::ffff:7f00:1",
    "64:ff9b::a00:1", "fe80::1", "fe80::1%eth0", "fc00::1", "fd12::1", "ff02::1", "2001:db8::1", "2002:7f00:1::", "2001::1", "nonsense",
  ])
    assert.ok(!isPublicIp(ip), ip);
});

test("refuses private addresses however they are written", async () => {
  for (const host of [
    "localhost", "127.0.0.1", "10.0.0.5", "169.254.169.254", "[::1]", "[::ffff:127.0.0.1]", "[fd00::1]",
    "2130706433", "0x7f000001", "0177.0.0.1", "127.1", "0", "postgres",
  ])
    await rejects(safeFetch(`http://${host}/`), "blocked_address");
});

test("refuses names that resolve to a private address, with the real resolver too", async () => {
  await rejects(safeFetch("http://localhost./"), "blocked_address");
  await rejects(safeFetch(`http://internal.test:${internalPort}/`, {}, policy), "blocked_address");
  await rejects(safeFetch(`http://mixed.test:${internalPort}/`, {}, policy), "blocked_address");
  await rejects(safeFetch(`http://mapped.test:${internalPort}/`, {}, policy), "blocked_address");
  assert.equal(internalHits, 0);
});

test("refuses other schemes and ports", async () => {
  for (const url of ["file:///etc/passwd", "ftp://example.com/", "gopher://example.com/", "javascript:alert(1)"])
    await rejects(safeFetch(url), "blocked_scheme");
  for (const url of ["http://example.com:5432/", "https://example.com:22/", "http://example.com:8080/"])
    await rejects(safeFetch(url), "blocked_port");
  await rejects(safeFetch("not a url"), "invalid_url");
});

test("refuses a redirect to a private address without contacting it", async () => {
  for (const [target, code] of [
    [`http://127.0.0.2:${internalPort}/admin`, "blocked_address"],
    [`http://internal.test:${internalPort}/`, "blocked_address"],
    [`//internal.test:${internalPort}/`, "blocked_address"],
    ["http://[::1]/", "blocked_address"],
    ["http://2130706434/", "blocked_address"],
    ["file:///etc/passwd", "blocked_scheme"],
  ]) {
    handler = redirectTo(target);
    await rejects(get(), code);
  }
  assert.equal(internalHits, 0);
});

test("checks a later redirect as well, and reports the steps before it", async () => {
  const target = `http://internal.test:${internalPort}/secret`;
  handler = (request, response) => redirectTo(request.url === "/" ? "/next" : target)(request, response);
  await assert.rejects(get(), (error: SafeFetchError) => {
    assert.deepEqual(error.hops, [{ url: `${base}/`, status: 302 }, { url: `${base}/next`, status: 302 }]);
    assert.equal(error.url, target);
    return true;
  });
  assert.equal(internalHits, 0);
});

test("DNS that changes its answer after the check gains nothing", async () => {
  let calls = 0;
  handler = (_, response) => response.end("ok");
  const rebinding = { ...policy, resolve: async () => [{ address: ++calls === 1 ? "127.0.0.1" : "127.0.0.2", family: 4 }] };
  await safeFetch(`${base}/`, {}, rebinding);
  assert.equal(calls, 1);
  await rejects(safeFetch(`${base}/`, {}, rebinding), "blocked_address");
  assert.equal(internalHits, 0);
});

test("follows redirects, relative ones too, and stops after the limit", async () => {
  handler = (request, response) => (request.url === "/end" ? response.end("done") : redirectTo("end")(request, response));
  const result = await get("/start", { maxBytes: 100 });
  assert.equal(result.url, `${base}/end`);
  assert.equal(result.body.toString(), "done");
  assert.deepEqual(result.hops.map((hop) => hop.status), [302, 200]);

  let requests = 0;
  handler = (request, response) => {
    requests++;
    redirectTo("/again")(request, response);
  };
  await rejects(get(), "too_many_redirects");
  assert.equal(requests, 11);
});

test("stops at the time limit, before and during the body", async () => {
  handler = () => {};
  await rejects(get("/", { timeoutMs: 100 }), "site_timeout");
  handler = (_, response) => void response.write("partial");
  await rejects(get("/", { timeoutMs: 100, maxBytes: 1_000 }), "site_timeout");
  handler = (_, response) => void response.writeHead(200, { "content-encoding": "gzip" }).write(gzipSync("x").subarray(0, 12));
  await rejects(get("/", { timeoutMs: 100, maxBytes: 1_000 }), "site_timeout");
});

test("counts size after decompression", async () => {
  handler = (_, response) => response.writeHead(200, { "content-encoding": "gzip" }).end(gzipSync(Buffer.alloc(50_000_000)));
  const bomb = await get("/", { maxBytes: 1_000 });
  assert.equal(bomb.body.length, 1_000);
  assert.equal(bomb.truncated, true);
  handler = (_, response) => response.writeHead(200, { "content-encoding": "gzip" }).end(gzipSync("hello"));
  const small = await get("/", { maxBytes: 5 });
  assert.equal(small.body.toString(), "hello");
  assert.equal(small.truncated, false);
});

test("can hand out the body as it was sent, and the time each step took", async () => {
  const packed = gzipSync("hello");
  handler = (_, response) => void setTimeout(() => response.writeHead(200, { "content-encoding": "gzip" }).end(packed), 60);
  const { body, timings } = await get("/", { maxBytes: 1_000, decompress: false });
  assert.deepEqual(body, packed);
  assert.ok(timings.wait >= 50 && timings.dns !== null && timings.connect >= 0 && timings.download >= 0);
  assert.equal(timings.tls, null);
});

test("shows the headers of every step", async () => {
  handler = (request, response) =>
    request.url === "/" ? response.writeHead(302, { location: "/b", "set-cookie": "a=1" }).end() : response.end();
  const seen: unknown[] = [];
  await get("/", { onAnswer: ({ url, headers }: { url: string; headers: Record<string, unknown> }) => seen.push([url, headers["set-cookie"]]) });
  assert.deepEqual(seen, [[`${base}/`, ["a=1"]], [`${base}/b`, undefined]]);
});

test("passes on neither credentials nor cookies", async () => {
  const seen: unknown[] = [];
  handler = (request, response) => {
    seen.push(request.headers.authorization, request.headers.cookie);
    if (request.url === "/") response.writeHead(302, { location: "/b", "set-cookie": "a=1" }).end();
    else response.end();
  };
  await safeFetch(`${base.replace("http://", "http://user:pass@")}/`, {}, policy);
  assert.deepEqual(seen, [undefined, undefined, undefined, undefined]);
});

test("explains failures without the address in the message", async () => {
  await assert.rejects(safeFetch("http://missing.test/", {}, policy), (error: SafeFetchError) => {
    assert.equal(error.code, "host_not_found");
    assert.doesNotMatch(error.message, /missing\.test/);
    return true;
  });
  handler = (request) => void request.socket.destroy();
  await rejects(get(), "site_unreachable");
});

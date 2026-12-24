import assert from "node:assert/strict";
import { test } from "node:test";
import { publicIpField } from "@/server/fields";
import { lookUpIp, readCpe } from "./internetdb";

const reply = (status: number, body: unknown) => (async () => Response.json(body, { status })) as unknown as typeof fetch;

test("sorts what is known about an address", async () => {
  const result = await lookUpIp("192.0.2.1", reply(200, {
    ip: "192.0.2.1", ports: [443, 80], hostnames: ["b.test", "a.test"], cpes: ["cpe:/a:f5:nginx:1.18.0"], tags: ["cdn"], vulns: ["CVE-2021-999", "CVE-2023-1", "CVE-2021-23017"],
  }));
  assert.ok(result.status === "found");
  assert.deepEqual(result.ports, [80, 443]);
  assert.deepEqual(result.hostnames, ["a.test", "b.test"]);
  assert.deepEqual(result.software, ["f5 nginx 1.18.0"]);
  assert.deepEqual(result.vulnerabilities, ["CVE-2023-1", "CVE-2021-23017", "CVE-2021-999"]);
});

test("an unknown address is an answer, a failure is not", async () => {
  assert.equal((await lookUpIp("192.0.2.1", reply(404, { detail: "No information available" }))).status, "unknown");
  await assert.rejects(lookUpIp("192.0.2.1", reply(500, {})), { code: "upstream_error" });
});

test("reads software names", () => {
  assert.equal(readCpe("cpe:/a:cloudflare:cloudflare"), "cloudflare");
  assert.equal(readCpe("cpe:/o:canonical:ubuntu_linux"), "canonical ubuntu linux");
  assert.equal(readCpe("cpe:2.3:a:openbsd:openssh:8.2:*"), "openbsd openssh 8.2");
  assert.equal(readCpe("odd"), "odd");
});

test("private addresses are refused before the service is asked", () => {
  assert.equal(publicIpField.parse("1.1.1.1"), "1.1.1.1");
  for (const ip of ["192.168.1.1", "127.0.0.1", "::1", "fd00::1"]) {
    const result = publicIpField.safeParse(ip);
    assert.match(result.error!.issues[0].message, /local network/, ip);
  }
});

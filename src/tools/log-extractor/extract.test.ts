import assert from "node:assert/strict";
import { test } from "node:test";
import { InputError } from "@/lib/text-tool";
import { extract } from "./extract";

test("counts unique values, most frequent first", () => {
  const { lists, data } = extract("198.51.100.2 GET\n203.0.113.7 GET\n203.0.113.7 POST\n203.0.113.7 GET");
  assert.deepEqual(lists, [{ title: "IP addresses (2)", what: "IP address", items: [{ value: "203.0.113.7", note: "3 times" }, { value: "198.51.100.2", note: "1 time" }] }]);
  assert.deepEqual((data as { ipAddresses: unknown }).ipAddresses, [{ value: "203.0.113.7", times: 3 }, { value: "198.51.100.2", times: 1 }]);
});

test("reads defanged text", () => {
  const { data } = extract("hxxps://evil[.]com/a from bad[@]evil[.]com at 203[.]0[.]113[.]7");
  assert.deepEqual(data, { links: [{ value: "https://evil.com/a", times: 1 }], ipAddresses: [{ value: "203.0.113.7", times: 1 }], emails: [{ value: "bad@evil.com", times: 1 }] });
});

test("says so when there is nothing", () => {
  assert.throws(() => extract("version 1.2.3.4.5 or 999.1.1.1"), InputError);
});

test("handles a log of a million characters", () => {
  const line = "203.0.113.7 - - [24/Dec/2026:10:00:00 +0000] \"GET /a?b=c HTTP/1.1\" 200 512 \"https://example.com/\" \"Mozilla/5.0\"\n";
  const start = performance.now();
  extract(line.repeat(Math.floor(1_000_000 / line.length)));
  assert.ok(performance.now() - start < 3_000);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { detectInput } from "./detect-input";

const cases: [string, ReturnType<typeof detectInput>][] = [
  ["example.com", { kind: "domain", value: "example.com" }],
  ["1.1.1.1", { kind: "ip", value: "1.1.1.1" }],
  ["2606:4700:4700::1111", { kind: "ip", value: "2606:4700:4700::1111" }],
  [
    "https://example.com/login?x=1",
    { kind: "url", value: "https://example.com/login?x=1", domain: "example.com" },
  ],
  ["example.com/login", { kind: "url", value: "http://example.com/login", domain: "example.com" }],
  ["http://1.1.1.1/", { kind: "url", value: "http://1.1.1.1/", domain: undefined }],
  ["budi_santoso", { kind: "username", value: "budi_santoso" }],
  ["@budi_santoso", { kind: "username", value: "budi_santoso" }],
  ["@budi.santoso", { kind: "username", value: "budi.santoso" }],
  ["", null],
  ["two words", null],
  ["999.1.1.1", null],
  ["1.1.1.1.", null],
  ["someone@example.com", null],
  ["https://", null],
];
for (const [input, expected] of cases) {
  test(`detects ${JSON.stringify(input)}`, () => assert.deepEqual(detectInput(input), expected));
}

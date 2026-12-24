import assert from "node:assert/strict";
import { test } from "node:test";
import { ToolError } from "@/lib/tool-error";
import { fakeDns } from "@/tools/dns-lookup/fake-dns";
import type { RegistryAnswer } from "@/tools/whois/types";
import { checkAvailability } from "./availability";
import { ENDINGS, parseName } from "./types";

const answer = (domain: string, rest: object) => ({ domain, checkedAt: "", ...rest }) as RegistryAnswer;

test("accepts names with and without an ending", () => {
  assert.equal(parseName(" TokoBudi "), "tokobudi");
  assert.equal(parseName("https://www.tokobudi.com/x"), "www.tokobudi.com");
  assert.equal(parseName("münchen"), "xn--mnchen-3ya");
  for (const wrong of ["toko budi", "", "-toko", "toko_budi", "toko/budi", "budi@toko", "a".repeat(64)]) assert.equal(parseName(wrong), null, wrong);
});

test("a name with name servers is taken, without asking the registry", async () => {
  const { names } = await checkAvailability("www.example.com", () => assert.fail("asked"), fakeDns({ "NS example.com": ["a.iana-servers.net."] }));
  assert.deepEqual(names, [{ domain: "example.com", status: "taken" }]);
});

test("only the registry can say that a name is free", async () => {
  const { names } = await checkAvailability("tokobudi", async (domain) => {
    if (domain.endsWith(".com")) return answer(domain, { status: "not_registered" });
    if (domain.endsWith(".net")) return answer(domain, { status: "found" });
    if (domain.endsWith(".org")) return answer(domain, { status: "no_rdap", ending: "org" });
    throw new ToolError(504, "upstream_timeout", "");
  }, fakeDns({ "NS tokobudi.com": "missing", "NS tokobudi.org": "missing", "NS tokobudi.id": "missing" }));
  assert.equal(names.length, ENDINGS.length);
  const status = Object.fromEntries(names.map(({ domain, status }) => [domain, status]));
  assert.deepEqual([status["tokobudi.com"], status["tokobudi.net"], status["tokobudi.org"], status["tokobudi.id"]], ["free", "taken", "unknown", "unknown"]);
});

test("refuses an ending that does not exist", async () => {
  await assert.rejects(checkAvailability("toko.budi", () => assert.fail("asked"), fakeDns({})), { code: "unknown_ending" });
});

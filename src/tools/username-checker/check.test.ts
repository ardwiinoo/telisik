import assert from "node:assert/strict";
import { test } from "node:test";
import { SafeFetchError, type SafeResponse } from "@/server/safe-fetch";
import { askSite, canAsk, eachAtOnce, readAnswer, type Site } from "./check";
import { replay, searchSites } from "./search";
import data from "./sites.json";
import type { Line, Status } from "./types";

const sites = data.sites as Site[];
const site = (rest: Partial<Site> = {}): Site => ({
  name: "Example", category: "Social", check: "https://example.com/{account}",
  found: { status: 200, text: "Profile of" }, missing: { status: 200, text: "No such user" }, known: "budi", ...rest,
});

test("only a clear sign counts", () => {
  assert.equal(readAnswer(site(), 200, "Profile of budi"), "found");
  assert.equal(readAnswer(site(), 200, "No such user"), "missing");
  assert.equal(readAnswer(site(), 404, "anything"), "missing");
  for (const [status, body] of [[200, "Are you a robot?"], [403, "Profile of"], [429, ""], [503, "No such user"], [302, ""]] as const)
    assert.equal(readAnswer(site(), status, body), "unknown");
});

test("a page that names both signs has an account", () => {
  assert.equal(readAnswer(site(), 200, "Profile of budi <script>'No such user'</script>"), "found");
});

test("a site that marks accounts with 404 is not read backwards", () => {
  assert.equal(readAnswer(site({ found: { status: 404, text: "taken" } }), 404, "free"), "unknown");
});

test("does not ask sites that cannot have the name", () => {
  const own = site({ check: "https://{account}.example.com/" });
  assert.equal(canAsk(own, "budi-s"), true);
  for (const name of ["budi.evil", "budi_s", "-budi"]) assert.equal(canAsk(own, name), false);
  assert.equal(canAsk(site({ noDots: true }), "budi.s"), false);
  assert.equal(canAsk(site(), "budi.s"), true);
});

test("a site that fails is unknown", async () => {
  const failing = async () => { throw new SafeFetchError(504, "site_timeout", ""); };
  assert.equal(await askSite(site(), "budi", undefined, failing), "unknown");
  let asked = "";
  const answering = async (url: string) => { asked = url; return { status: 200, body: Buffer.from("Profile of") } as SafeResponse; };
  assert.equal(await askSite(site(), "budi", undefined, answering), "found");
  assert.equal(asked, "https://example.com/budi");
});

test("asks a limited number at once", async () => {
  let now = 0, most = 0, done = 0;
  await eachAtOnce(Array.from({ length: 30 }), 4, async () => {
    most = Math.max(most, ++now);
    await new Promise((resolve) => setTimeout(resolve, 1));
    now--; done++;
  });
  assert.deepEqual([most, done], [4, 30]);
});

const three = ["A", "B", "C"].map((name) => site({ name, page: `https://${name}.example/{account}` }));
const status = (name: string): Status => (name === "A" ? "found" : name === "B" ? "missing" : "unknown");

test("reports every site, and the same again from the cache", async () => {
  const live: Line[] = [], again: Line[] = [];
  const outcome = await searchSites(three, "budi", (line) => live.push(line), new AbortController().signal, async ({ name }) => status(name));
  assert.deepEqual(live, [{ status: "found", name: "A", category: "Social", url: "https://A.example/budi" }, { status: "missing" }, { status: "unknown", name: "C", category: "Social", url: "https://C.example/budi" }]);
  assert.ok(!JSON.stringify(outcome).includes("budi"));
  replay(three, "budi", outcome, (line) => again.push(line));
  assert.deepEqual(again, live);
});

test("stops asking when the visitor leaves", async () => {
  const left = new AbortController();
  let asked = 0;
  const many = Array.from({ length: 200 }, (_, index) => site({ name: String(index) }));
  await assert.rejects(searchSites(many, "budi", () => {}, left.signal, async () => {
    if (++asked === 30) left.abort();
    await new Promise((resolve) => setTimeout(resolve, 1));
    return "missing";
  }));
  assert.ok(asked <= 40, String(asked));
});

test("the list is usable", () => {
  assert.equal(new Set(sites.map(({ name }) => name)).size, sites.length);
  for (const { name, check, page = check, found, category } of sites) {
    assert.ok(check.startsWith("https://") && check.includes("{account}") && page.includes("{account}"), name);
    assert.match(page, /^https:\/\//, name);
    assert.ok(found.text.length >= 4, `${name}: too little to recognise an account`);
    assert.ok(!/nsfw|dating|health|politic/i.test(category), name);
  }
});

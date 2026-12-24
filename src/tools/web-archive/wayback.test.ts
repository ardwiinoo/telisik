import assert from "node:assert/strict";
import { test } from "node:test";
import { findCopies, lifetime } from "./wayback";

const HEAD = ["timestamp", "original", "statuscode"];
const row = (year: number, status = "200") => [`${year}0102030405`, "http://example.com:80/", status];
type Answer = unknown[][] | "down";
const archive = (first: Answer, latest: Answer, yearly: Answer) =>
  (async (url: string) => {
    const query = new URL(url).searchParams;
    const answer = query.get("collapse") ? yearly : query.get("limit") === "1" ? first : latest;
    return answer === "down" ? new Response("", { status: 503 }) : Response.json(answer);
  }) as unknown as typeof fetch;

test("shows the first, latest and yearly copies, newest first", async () => {
  const result = await findCopies("https://example.com/", archive([HEAD, row(2019)], [HEAD, row(2026)], [HEAD, row(2019), row(2020, "-"), row(2026)]));
  assert.ok(result.status === "found");
  assert.equal(result.first?.takenAt, "2019-01-02T03:04:05Z");
  assert.equal(result.latest?.link, "https://web.archive.org/web/20260102030405/http://example.com:80/");
  assert.deepEqual(result.yearly?.map((copy) => copy.takenAt.slice(0, 4)), ["2026", "2020", "2019"]);
  assert.equal(result.yearly?.[1].status, null);
  assert.equal(lifetime(result), 21_600);
});

test("keeps what worked when the yearly list fails, for a short time", async () => {
  const result = await findCopies("https://example.com/", archive([HEAD, row(2019)], [HEAD, row(2026)], "down"));
  assert.ok(result.status === "found" && result.first && result.latest);
  assert.equal(result.yearly, null);
  assert.equal(lifetime(result), 60);
});

test("a failure is never reported as 'never archived'", async () => {
  assert.equal((await findCopies("https://example.com/", archive([], [], []))).status, "none");
  assert.equal((await findCopies("https://example.com/", archive([], "down", "down"))).status, "none");
  await assert.rejects(findCopies("https://example.com/", archive("down", "down", "down")), { code: "upstream_error" });
  await assert.rejects(findCopies("https://example.com/", archive("down", [], "down")), { code: "upstream_error" });
});

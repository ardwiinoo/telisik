import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { countBreaches } from "./pwned";

// SHA-1 of "password" is 5BAA6 1E4C9B93F3F0682250B6CF8331B7EE68FD8.
const SUFFIX = "1E4C9B93F3F0682250B6CF8331B7EE68FD8";
const OTHER = "0018A45C4D1DEF81644B54AB7F969B88D65";
const reply = (body: string, status = 200) =>
  mock.fn<typeof fetch>(async () => new Response(body, { status }));

test("sends only the range and asks for padding", async () => {
  const fetcher = reply(`${OTHER}:3\r\n${SUFFIX}:42\r\n`);
  assert.equal(await countBreaches("password", undefined, fetcher), 42);
  const [url, init] = fetcher.mock.calls[0].arguments;
  assert.equal(url, "https://api.pwnedpasswords.com/range/5BAA6");
  assert.equal(new Headers(init!.headers).get("add-padding"), "true");
  assert.doesNotMatch(JSON.stringify([url, init]), /password"|1E4C9/);
});

test("absent and padded entries count as not found", async () => {
  assert.equal(await countBreaches("password", undefined, reply(`${OTHER}:3`)), 0);
  assert.equal(await countBreaches("password", undefined, reply(`${SUFFIX}:0`)), 0);
});

test("failures and unexpected pages are errors, never 'not found'", async () => {
  for (const fetcher of [reply("", 503), reply("<html>Log in</html>"), reply("")]) {
    await assert.rejects(countBreaches("password", undefined, fetcher), { code: "upstream_error" });
  }
});

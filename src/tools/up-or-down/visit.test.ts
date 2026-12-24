import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeSite } from "@/server/fake-site";
import { visitSite } from "./visit";

const URL_ = "https://a.test/";
const title = async (page: Parameters<typeof fakeSite>[0][string]) => (await visitSite(URL_, fakeSite({ [URL_]: page }))).notice.title;

test("tells up from refused, missing and broken", async () => {
  assert.equal(await title({}), "Up");
  assert.equal(await title({ status: 403 }), "Up, but it refused our visit");
  assert.equal(await title({ status: 404 }), "The site is up, but this page is not there");
  assert.equal(await title({ status: 500 }), "The site has a problem");
  assert.equal(await title({ status: 522 }), "The server behind Cloudflare is down");
});

test("calls a site down only after two failures", async () => {
  const flaky = fakeSite({ [URL_]: ["site_timeout", {}] });
  assert.equal((await visitSite(URL_, flaky)).notice.title, "Up");
  assert.equal(flaky.asked.length, 2);
  const report = await visitSite(URL_, fakeSite({ [URL_]: "site_unreachable" }));
  assert.equal(report.notice.title, "Down for Telisik too");
  assert.match(report.notice.text!, /did not accept/);
});

test("names a missing domain and a bad certificate, without a second try", async () => {
  const site = fakeSite({ [URL_]: "invalid_certificate" });
  assert.equal((await visitSite(URL_, site)).notice.title, "Up, but browsers warn about it");
  assert.equal(site.asked.length, 1);
  assert.equal(await title("host_not_found"), "There is no website at this address");
});

test("what Telisik refuses or cannot find out is not an outage", async () => {
  await assert.rejects(title("blocked_address"), { code: "blocked_address" });
  await assert.rejects(title("dns_failed"), { code: "dns_failed" });
});

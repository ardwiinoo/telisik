import assert from "node:assert/strict";
import { test } from "node:test";
import { detect } from "./detect";

const found = (html: string, headers = {}) => Object.fromEntries(detect(headers, html).map((t) => [t.name, t.version]));

test("reads versions from headers and the page", () => {
  const result = detect({ server: "nginx/1.25.3", "x-powered-by": "PHP/8.3.1" }, '<meta name="generator" content="WordPress 6.8" />');
  assert.deepEqual(result.map(({ name, version, evidence }) => [name, version, evidence]), [
    ["nginx", "1.25.3", "Header server: nginx/1.25.3"],
    ["PHP", "8.3.1", "Header x-powered-by: PHP/8.3.1"],
    ["WordPress", "6.8", "Page names its generator: WordPress 6.8"],
  ]);
});

test("recognises software by its files", () => {
  assert.deepEqual(found('<link href="/wp-content/plugins/woocommerce/a.css"><script src="https://code.jquery.com/jquery-3.7.1.min.js">'), {
    WordPress: null, WooCommerce: null, jQuery: "3.7.1",
  });
  assert.deepEqual(found('<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css">'), { Bootstrap: "5.3.3" });
  assert.deepEqual(found('<script src="/_next/static/chunks/main.js"></script><app-root ng-version="19.0.1">'), { "Next.js": null, Angular: "19.0.1" });
  assert.deepEqual(found('<script async src="https://www.googletagmanager.com/gtag/js?id=G-1">'), { "Google Analytics or Tag Manager": null });
});

test("mentions in the text are not evidence", () => {
  assert.deepEqual(found("<p>We moved from WordPress and jquery.js to nginx/1.0 and /_next/static/ yesterday.</p>"), {});
  assert.deepEqual(found(""), {});
});

test("names cookies without values and keeps evidence short", () => {
  const [laravel] = detect({ "set-cookie": ["laravel_session=secret-token; path=/"] }, "");
  assert.equal(laravel.evidence, "Cookie laravel_session");
  const [wordpress] = detect({}, `<link href="/${"a".repeat(300)}/wp-content/x.css">`);
  assert.equal(wordpress.evidence.length, 120);
});

test("stays fast on a hostile page", () => {
  const start = performance.now();
  for (const piece of ['<meta name="generator" ', 'src="', "<meta ", "<meta x>", 'src="bootstrap@1.1', "jquery-1."]) detect({}, piece.repeat(1_000_000 / piece.length));
  assert.ok(performance.now() - start < 1_500, `${Math.round(performance.now() - start)} ms`);
});

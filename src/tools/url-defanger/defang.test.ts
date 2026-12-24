import assert from "node:assert/strict";
import { test } from "node:test";
import { InputError } from "@/lib/text-tool";
import { defang, restore } from "./defang";

const run = (text: string) => defang(text).values![0].value;

test("changes only the host and scheme of a link", () => {
  assert.equal(run("Open https://evil.example.com/a.php now."), "Open hxxps://evil[.]example[.]com/a.php now.");
  assert.equal(run("(HTTP://a.com:8080/x.html?u=b.com)."), "(hxxp://a[.]com:8080/x.html?u=b.com).");
});

test("covers domains, IP addresses and emails", () => {
  assert.equal(run("evil.com/x.js, 203.0.113.7, 2001:db8::1, a.b@evil.com"), "evil[.]com/x.js, 203[.]0[.]113[.]7, 2001[:]db8[:][:]1, a[.]b[@]evil[.]com");
});

test("leaves other text alone", () => {
  for (const text of ["at 12:34:56 we had 3.5 of 1.2.3.4.5", "nothing here", "gaji.Kami error.message"]) assert.throws(() => run(text), InputError);
});

test("does nothing twice, and can be undone", () => {
  const text = "See https://evil.example.com/a, mail x@evil.com, ftp://files.example.com or 203.0.113.7 and 2001:db8::1";
  const once = run(text);
  assert.throws(() => run(once), InputError);
  assert.equal(restore(once).values![0].value, text);
});

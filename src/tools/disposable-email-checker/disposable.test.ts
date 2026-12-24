import assert from "node:assert/strict";
import { test } from "node:test";
import { InputError } from "@/lib/text-tool";
import { checkAddresses, findListed } from "./disposable";

const title = (input: string) => checkAddresses(input).notice!.title;

test("knows services, also at a subdomain", () => {
  assert.equal(title("Budi <budi@Mailinator.com>".split(" ")[1]), "Disposable address");
  assert.equal(findListed("inbox.mailinator.com"), "mailinator.com");
  assert.equal(title("yopmail.com"), "Disposable address");
});

test("does not match a part of a name", () => {
  assert.equal(findListed("my-mailinator-notes.com"), null);
  assert.equal(findListed("mailinator.com.example.org"), null);
});

test("ordinary services are not in the list, and that is not called safe", () => {
  for (const domain of ["gmail.com", "yahoo.co.id", "outlook.com", "icloud.com", "proton.me", "telkom.net", "ui.ac.id"]) assert.equal(findListed(domain), null, domain);
  assert.match(checkAddresses("budi@gmail.com").notice!.text!, /does not prove/);
});

test("checks several at once", () => {
  const result = checkAddresses("a@mailinator.com, b@gmail.com");
  assert.equal(result.notice!.title, "1 of 2 are disposable");
  assert.deepEqual(result.lists![0].items.map(({ note }) => note), ["disposable", "not in the list"]);
  assert.deepEqual(checkAddresses(" "), {});
  assert.throws(() => checkAddresses("budi"), InputError);
});

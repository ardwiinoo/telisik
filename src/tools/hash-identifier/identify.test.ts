import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { InputError } from "@/lib/text-tool";
import { identifyHash } from "./identify";

const kinds = (hash: string) => identifyHash(hash).lists![0].items;
const names = (hash: string) => kinds(hash).map((kind) => kind.value);

test("lists every candidate for a length, most likely first", () => {
  assert.deepEqual(names("5f4dcc3b5aa765d61d8327deb882cf99").slice(0, 2), ["MD5", "NTLM"]);
  for (const [name, label] of [["sha1", "SHA-1"], ["sha224", "SHA-224"], ["sha256", "SHA-256"], ["sha384", "SHA-384"], ["sha512", "SHA-512"]])
    assert.equal(names(createHash(name).update("x").digest("hex"))[0], label);
});

test("reads the cost of password hashes", () => {
  const bcrypt = `$2b$12$${"a".repeat(53)}`;
  assert.deepEqual(kinds(bcrypt), [{ value: "bcrypt", note: "cost 12" }]);
  assert.match(kinds("$2b$12$abc")[0].note!, /cost 12, not complete/);
  assert.equal(kinds("pbkdf2_sha256$600000$salt$hash=")[0].note, "rounds 600000");
});

test("recognises other formats", () => {
  const formats = { "$argon2id$v=19$m=65536,t=3,p=4$c2FsdA$aGFzaA": "Argon2", "$6$salt$hash": "SHA-512 crypt", "$P$B12345678901234567890123456789012": "phpass", "*2470C0C06DEE42FD1618BB99005ADCA2EC9D1E19": "MySQL 4.1", "$1$salt$hash": "MD5 crypt" };
  for (const [hash, name] of Object.entries(formats)) assert.ok(names(hash)[0].startsWith(name), hash);
});

test("says so when nothing fits", () => {
  for (const input of ["hello", "abc123", " ", "a b"]) assert.throws(() => identifyHash(input), InputError);
});

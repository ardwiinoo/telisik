import assert from "node:assert/strict";
import { test } from "node:test";
import { parseMac } from "./mac";
import { describeMac } from "./makers";

const title = (mac: string) => describeMac(parseMac(mac)!).notice.title;

test("reads every notation and cuts off what numbers the device", () => {
  for (const mac of ["00:1b:63:84:45:e6", "00-1B-63-84-45-E6", "001b.6384.45e6", "001B638445E6", "0:1b:63:84:45:e6"]) assert.equal(parseMac(mac), "001B63844", mac);
  assert.equal(parseMac("00:1B:63"), "001B63");
  assert.equal(parseMac("001B63844"), "001B63844");
  for (const wrong of ["", "00:1B", "hello world", "00:1B:63:84:45:E6:7"]) assert.equal(parseMac(wrong), null, wrong);
});

test("finds makers of large, medium and small blocks", () => {
  assert.equal(title("00:1B:63:84:45:E6"), "Apple, Inc.");
  assert.equal(title("C8:5C:E2:71:23:45"), "SYNERGY SYSTEMS AND SOLUTIONS");
  assert.equal(title("8C:1F:64:AF:A1:23"), "DATA ELECTRONIC DEVICES, INC");
  assert.equal(title("8C:1F:64"), "Shared by several makers");
});

test("names no maker for made-up and group addresses", () => {
  assert.equal(title("DA:A1:19:00:00:01"), "A made-up address");
  assert.match(describeMac("024200000").notice.text!, /Docker/);
  assert.match(describeMac("FFFFFFFFF").notice.text!, /broadcast/);
  assert.equal(title("01:00:5E:00:00:01"), "Not one device, but a group");
});

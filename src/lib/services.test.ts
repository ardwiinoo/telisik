import assert from "node:assert/strict";
import { test } from "node:test";
import { findTool, TOOLS } from "@/tools/registry";
import { ASKS_MANY, SERVICES, servicesOf, timeAgo } from "./services";

test("every tool with a third party has a status, and no other", () => {
  for (const { slug, service } of TOOLS) assert.equal(servicesOf(slug).length > 0, service !== null && !ASKS_MANY.includes(slug), slug);
  for (const { tools } of SERVICES) for (const slug of tools) assert.ok(findTool(slug), slug);
});

test("tools that need a key depend on a service with a quota", () => {
  for (const { slug, needsKey } of TOOLS) assert.equal(servicesOf(slug).some(({ hasQuota }) => hasQuota), Boolean(needsKey), slug);
});

test("tells how long ago something was", () => {
  const ago = (seconds: number) => timeAgo(new Date(1e12 - seconds * 1_000).toISOString(), 1e12);
  assert.deepEqual([-5, 30, 60, 300, 3_600, 90_000].map(ago), ["just now", "just now", "1 minute ago", "5 minutes ago", "1 hour ago", "25 hours ago"]);
});

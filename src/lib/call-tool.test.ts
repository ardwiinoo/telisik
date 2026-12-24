import assert from "node:assert/strict";
import { test } from "node:test";
import { streamLines } from "@/server/stream-lines";
import { ToolError } from "./tool-error";
import { readLines } from "./call-tool";

async function linesOf(response: Response) {
  const lines: unknown[] = [];
  for await (const line of readLines(response.body!)) lines.push(JSON.parse(line));
  return lines;
}

test("lines survive any split, also inside a letter", async () => {
  const bytes = new TextEncoder().encode('{"a":"é"}\n{"b":2}\n{"c":3}');
  const stream = new ReadableStream({ start(controller) { for (const byte of bytes) controller.enqueue(Uint8Array.of(byte)); controller.close(); } });
  assert.deepEqual(await linesOf(new Response(stream)), [{ a: "é" }, { b: 2 }, { c: 3 }]);
});

test("sends an error as the last line, without details", async () => {
  assert.deepEqual(await linesOf(streamLines(async (send) => { send(1); throw new ToolError(503, "busy", "Busy."); })), [1, { error: { code: "busy", message: "Busy." } }]);
  const [last] = await linesOf(streamLines(async () => { throw new Error("secret"); }));
  assert.ok(!JSON.stringify(last).includes("secret"));
});

test("tells the tool when the visitor leaves", async () => {
  let left = false;
  const response = streamLines((send, signal) => new Promise((resolve) => {
    send(1);
    signal.addEventListener("abort", () => { left = true; resolve(); });
  }));
  const reader = response.body!.getReader();
  await reader.read();
  await reader.cancel();
  assert.equal(left, true);
});

import { ToolError, type ToolErrorBody } from "@/lib/tool-error";

const HEADERS = {
  "Content-Type": "application/x-ndjson; charset=utf-8",
  // Compressing would hold lines back until there is enough to compress.
  "Cache-Control": "no-store, no-transform",
};

/** A response that sends one line of JSON at a time. The signal fires when the visitor leaves. */
export function streamLines(run: (send: (line: unknown) => void, signal: AbortSignal) => Promise<void>): Response {
  const encoder = new TextEncoder();
  const left = new AbortController();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (line: unknown) => {
        if (!left.signal.aborted) controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
      };
      try {
        await run(send, left.signal);
      } catch (error) {
        const known = error instanceof ToolError ? error : new ToolError(500, "internal", "Something went wrong on our side. Try again in a moment.");
        send({ error: { code: known.code, message: known.message } } satisfies ToolErrorBody);
      }
      if (!left.signal.aborted) controller.close();
    },
    cancel: () => left.abort(),
  });
  return new Response(stream, { headers: HEADERS });
}

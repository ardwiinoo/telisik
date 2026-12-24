import { ToolError, type ToolErrorBody } from "./tool-error";

const post = (slug: string, input: unknown, signal: AbortSignal) =>
  fetch(`/api/tools/${slug}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal,
  });
const unreachable = () => new ToolError(0, "network", "Telisik could not be reached. Check your connection, then try again.");
const refused = (status: number, body: ToolErrorBody) => new ToolError(status, body.error.code, body.error.message, body.error.retryAfterSeconds);

/** Calls a server tool from the browser. Every failure becomes a ToolError with a readable message. */
export async function callTool<Result>(slug: string, input: unknown, signal: AbortSignal): Promise<Result> {
  let response: Response;
  let body: unknown;
  try {
    response = await post(slug, input, signal);
    body = await response.json();
  } catch (error) {
    if (signal.aborted) throw error;
    throw unreachable();
  }
  if (response.ok) return body as Result;
  throw refused(response.status, body as ToolErrorBody);
}

/** The same for a tool that answers with one line of JSON at a time. */
export async function streamTool<Line>(slug: string, input: unknown, signal: AbortSignal, onLine: (line: Line) => void) {
  try {
    const response = await post(slug, input, signal);
    if (!response.ok) throw refused(response.status, await response.json());
    for await (const line of readLines(response.body!)) {
      const value = JSON.parse(line) as Line | ToolErrorBody;
      if (typeof value === "object" && value !== null && "error" in value) throw refused(response.status, value);
      onLine(value as Line);
    }
  } catch (error) {
    if (signal.aborted || error instanceof ToolError) throw error;
    throw unreachable();
  }
}

export async function* readLines(stream: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  // Read by hand, because Safari cannot loop over a stream.
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let rest = "";
  for (;;) {
    const { done, value } = await reader.read();
    rest += decoder.decode(value, { stream: !done });
    const lines = rest.split("\n");
    rest = lines.pop()!;
    yield* lines.filter(Boolean);
    if (done) break;
  }
  if (rest) yield rest;
}

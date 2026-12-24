import { ToolError, type ToolErrorBody } from "./tool-error";

/** Calls a server tool from the browser. Every failure becomes a ToolError with a readable message. */
export async function callTool<Result>(slug: string, input: unknown, signal: AbortSignal): Promise<Result> {
  let response: Response;
  let body: unknown;
  try {
    response = await fetch(`/api/tools/${slug}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal,
    });
    body = await response.json();
  } catch (error) {
    if (signal.aborted) throw error;
    throw new ToolError(0, "network", "Telisik could not be reached. Check your connection, then try again.");
  }
  if (response.ok) return body as Result;
  const { code, message, retryAfterSeconds } = (body as ToolErrorBody).error;
  throw new ToolError(response.status, code, message, retryAfterSeconds);
}

import type { z } from "zod";
import { ToolError, type ToolErrorBody } from "@/lib/tool-error";
import { clientIp, hashIp } from "./client-ip";
import { readEnv } from "./env";
import { consumeRateLimit, type Limit } from "./rate-limit";

type Tool<Schema extends z.ZodType> = {
  slug: string;
  schema: Schema;
  limit: Limit;
  maxBodyBytes?: number;
  /** Returns data to send as JSON, or a response of its own, such as a stream. */
  handler: (input: z.output<Schema>) => Promise<unknown>;
};

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Runs a server tool: body size, validation, rate limit, handler, response.
 * Logs hold the slug, outcome and duration only. Never log the error object:
 * its message can contain what the user typed.
 */
export async function runTool<Schema extends z.ZodType>(
  request: Request,
  tool: Tool<Schema>,
  consume = consumeRateLimit,
): Promise<Response> {
  const startedAt = performance.now();
  let response: Response;
  let outcome = "ok";
  try {
    const input = parseInput(await readBody(request, tool.maxBodyBytes ?? 4_096), tool.schema);
    await enforceLimit(request, tool, consume);
    const result = await tool.handler(input);
    response = result instanceof Response ? result : Response.json(result, { headers: NO_STORE });
  } catch (error) {
    const known =
      error instanceof ToolError
        ? error
        : new ToolError(500, "internal", "Something went wrong on our side. Try again in a moment.");
    outcome = known.code;
    response = errorResponse(known);
  }
  console.log(`[tool] ${tool.slug} ${outcome} ${Math.round(performance.now() - startedAt)}ms`);
  return response;
}

async function readBody(request: Request, maxBytes: number): Promise<string> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (request.body) {
    // Counted while reading, because Content-Length can be missing or wrong.
    for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
      size += chunk.byteLength;
      if (size > maxBytes) throw new ToolError(413, "too_large", "The input is too long.");
      chunks.push(chunk);
    }
  }
  return Buffer.concat(chunks).toString("utf8");
}

function parseInput<Schema extends z.ZodType>(body: string, schema: Schema): z.output<Schema> {
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    throw new ToolError(400, "invalid_input", "The request is not valid JSON.");
  }
  const result = schema.safeParse(json);
  if (!result.success) throw new ToolError(400, "invalid_input", result.error.issues[0].message);
  return result.data;
}

/** Counts one use by this visitor and refuses it when there were too many. */
export async function enforceLimit(
  request: Request,
  tool: { slug: string; limit: Limit },
  consume = consumeRateLimit,
) {
  let result;
  try {
    const ipHash = hashIp(clientIp(request.headers), readEnv().IP_HASH_SALT);
    result = await consume(ipHash, tool.slug, tool.limit);
  } catch {
    throw new ToolError(503, "unavailable", "Telisik cannot take requests right now. Try again in a minute.");
  }
  if (!result.allowed) {
    throw new ToolError(
      429,
      "rate_limited",
      `You have reached the limit for this tool. Try again in ${waitText(result.retryAfterSeconds)}.`,
      result.retryAfterSeconds,
    );
  }
}

const waitText = (seconds: number) => (seconds < 120 ? `${seconds} seconds` : `${Math.ceil(seconds / 60)} minutes`);

function errorResponse({ status, code, message, retryAfterSeconds }: ToolError): Response {
  const body: ToolErrorBody = { error: { code, message, retryAfterSeconds } };
  const headers = new Headers(NO_STORE);
  if (retryAfterSeconds !== undefined) headers.set("Retry-After", String(retryAfterSeconds));
  return Response.json(body, { status, headers });
}

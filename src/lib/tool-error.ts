/** Error body sent by every server tool. */
export type ToolErrorBody = {
  error: { code: string; message: string; retryAfterSeconds?: number };
};

/** A failure whose message is safe and useful to show to the user. */
export class ToolError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
  }
}

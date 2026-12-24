/** Runs once when the server starts, before it accepts requests. Not run by `next build`. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const { runStartupTasks } = await import("./server/startup");
  await runStartupTasks();
}

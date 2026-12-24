import { callTool } from "@/lib/call-tool";
import { ToolError } from "@/lib/tool-error";
import { reportUrl, type ScanProgress, type ScanResult, type ScanStarted } from "./types";

/** urlscan.io advises to wait 10 seconds, then ask every 2 seconds or slower. */
const FIRST_WAIT_MS = 10_000;
const WAIT_MS = 3_000;
const GIVE_UP_MS = 90_000;

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    }, { once: true });
  });

/** Runs in the browser: starts a scan and asks for its result until it is there. */
export async function scan(
  url: string,
  signal: AbortSignal,
  call: typeof callTool = callTool,
  pause = sleep,
): Promise<ScanResult> {
  const { scanId } = await call<ScanStarted>("url-scanner", { url }, signal);
  const base = () => ({ asked: url, checkedAt: new Date().toISOString(), reportUrl: reportUrl(scanId) });
  for (let waited = 0, wait = FIRST_WAIT_MS; waited < GIVE_UP_MS; waited += wait, wait = WAIT_MS) {
    await pause(wait, signal);
    try {
      const progress = await call<ScanProgress>("url-scanner/result", { scanId }, signal);
      if (progress.status === "done") return { ...base(), ...progress };
    } catch (error) {
      // The scan itself goes on, so a passing failure is no reason to start over and use up quota.
      if (signal.aborted || (error instanceof ToolError && error.code === "upstream_denied")) throw error;
    }
  }
  return { ...base(), status: "slow" };
}

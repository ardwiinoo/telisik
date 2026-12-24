import { makeReport, type Report } from "@/lib/report";
import { safeFetch, SafeFetchError, type SafeResponse } from "@/server/safe-fetch";

/** Failures that say something about the site. Others, such as a private address, are errors for the user. */
const DOWN: Record<string, string> = {
  site_timeout: "It did not answer in time.",
  site_unreachable: "It did not accept the connection, or gave an unreadable answer.",
  tls_failed: "A secure connection could not be made.",
  too_many_redirects: "It keeps redirecting and never shows a page.",
};
const TIMEOUT_MS = 8_000;

export async function visitSite(asked: string, fetcher: typeof safeFetch = safeFetch): Promise<Report> {
  const visit = () => fetcher(asked, { timeoutMs: TIMEOUT_MS });
  const failed = (error: unknown) => {
    if (error instanceof SafeFetchError) return error;
    throw error;
  };
  // One lost packet is no outage, so a failure counts only when it happens twice.
  const first = await visit().catch(failed);
  const answer = first instanceof SafeFetchError && first.code in DOWN ? await visit().catch(failed) : first;
  return answer instanceof SafeFetchError ? describeFailure(asked, answer) : describeAnswer(asked, answer);
}

function describeFailure(asked: string, error: SafeFetchError): Report {
  const links = [{ label: `Check the DNS of ${new URL(asked).hostname}`, href: `/tools/dns-lookup#q=${encodeURIComponent(new URL(asked).hostname)}` }];
  if (error.code === "host_not_found")
    return makeReport(asked, { notice: { tone: "danger", title: "There is no website at this address", text: "The name has no address in DNS. Check the spelling. If it is right, the domain may have expired." }, links });
  if (error.code === "invalid_certificate")
    return makeReport(asked, {
      notice: { tone: "danger", title: "Up, but browsers warn about it", text: "The site answers, but its security certificate is not valid. Most visitors turn back at the warning." },
      links: [{ label: "See what is wrong with the certificate", href: `/tools/ssl-checker#q=${encodeURIComponent(new URL(asked).hostname)}` }],
    });
  if (!(error.code in DOWN)) throw error;
  return makeReport(asked, {
    notice: { tone: "danger", title: "Down for Telisik too", text: `${DOWN[error.code]} Telisik tried twice.` },
    remarks: ["If the site works for you, it may block servers like ours, or only be down in some places."],
    links,
  });
}

function describeAnswer(asked: string, { url, status, timings }: SafeResponse): Report {
  const time = Math.round((timings.dns ?? 0) + timings.connect + (timings.tls ?? 0) + timings.wait);
  const rows = [
    { label: "Status", value: String(status) },
    { label: "Answered in", value: `${time.toLocaleString("en-US")} ms` },
    ...(url !== asked ? [{ label: "Page", value: url }] : []),
  ];
  return makeReport(asked, { notice: judge(status), rows });
}

function judge(status: number): Report["notice"] {
  if (status >= 500)
    return status >= 520 && status <= 530
      ? { tone: "danger", title: "The server behind Cloudflare is down", text: `Cloudflare answers, but cannot reach the website itself (${status}). Only its owner can fix that.` }
      : { tone: "danger", title: "The site has a problem", text: `The server answers, but with an error of its own (${status}). ${status === 503 ? "It is overloaded or under maintenance." : "Its owner has to fix it."}` };
  if (status === 401 || status === 403 || status === 429)
    return { tone: "accent", title: "Up, but it refused our visit", text: `The server answers with ${status}. Many sites refuse automatic visits, so it probably works in a browser.` };
  if (status === 404 || status === 410) return { tone: "accent", title: "The site is up, but this page is not there", text: `The server answers with ${status}.` };
  if (status >= 400) return { tone: "accent", title: "Up, but it did not accept the request", text: `The server answers with ${status}.` };
  return { tone: "accent", title: "Up", text: "If it does not open for you, the problem is probably on your side. Try another network, or empty the cache of your browser." };
}

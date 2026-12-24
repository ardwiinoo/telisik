import { parseIp } from "@/lib/ip";
import { askDns } from "@/tools/dns-lookup/doh";
import { cleanName, type RecordReport } from "@/tools/dns-lookup/report";

/** Mail services, by the end of the name of their servers. */
const PROVIDERS: [ending: string, name: string][] = [
  ["google.com", "Google Workspace or Gmail"], ["googlemail.com", "Google Workspace or Gmail"],
  ["mail.protection.outlook.com", "Microsoft 365"], ["mx.microsoft", "Microsoft 365"], ["olc.protection.outlook.com", "Outlook.com"],
  ["zoho.com", "Zoho Mail"], ["zoho.eu", "Zoho Mail"], ["zoho.in", "Zoho Mail"], ["protonmail.ch", "Proton Mail"], ["messagingengine.com", "Fastmail"],
  ["yandex.net", "Yandex Mail"], ["yandex.ru", "Yandex Mail"], ["yahoodns.net", "Yahoo Mail"], ["mail.icloud.com", "iCloud Mail"],
  ["mx.cloudflare.net", "Cloudflare Email Routing"], ["amazonaws.com", "Amazon SES or WorkMail"], ["titan.email", "Titan Email"],
  ["hostinger.com", "Hostinger"], ["privateemail.com", "Namecheap Private Email"], ["registrar-servers.com", "Namecheap email forwarding"], ["secureserver.net", "GoDaddy"],
  ["pphosted.com", "Proofpoint mail filter"], ["ppe-hosted.com", "Proofpoint mail filter"], ["mimecast.com", "Mimecast mail filter"], ["barracudanetworks.com", "Barracuda mail filter"],
  ["messagelabs.com", "Symantec mail filter"], ["iphmx.com", "Cisco mail filter"], ["trendmicro.com", "Trend Micro mail filter"], ["fireeyecloud.com", "Trellix mail filter"],
  ["mailgun.org", "Mailgun"], ["sendgrid.net", "SendGrid"], ["improvmx.com", "ImprovMX email forwarding"], ["simplelogin.co", "SimpleLogin"], ["qq.com", "Tencent Mail"], ["bytedance.com", "ByteDance"],
];
const providerOf = (host: string) => PROVIDERS.find(([ending]) => host === ending || host.endsWith(`.${ending}`))?.[1];

export async function explainMx(domain: string, fetcher: typeof fetch = fetch): Promise<RecordReport> {
  const { records, missing } = await askDns(domain, "MX", fetcher);
  const base = { domain, checkedAt: new Date().toISOString() };
  if (missing) return { ...base, status: "not_found" };

  const servers = records
    .map(({ value, ttl }) => {
      const [priority, host = ""] = value.trim().split(/\s+/);
      return { value, ttl, priority: Number(priority), host: cleanName(host) };
    })
    .sort((a, b) => a.priority - b.priority);
  // A single "0 ." is a promise to refuse all mail (RFC 7505).
  if (servers.length === 1 && servers[0].host === "")
    return { ...base, status: "found", records, remarks: [], notice: { tone: "accent", title: "This domain takes no mail", text: "Its owner says so with an empty MX record. An email address at this domain does not work." } };
  if (servers.length === 0)
    return {
      ...base, status: "found", records: [], remarks: [],
      notice: { tone: "neutral", title: "No mail servers", text: "Most likely this domain does not receive mail. Some senders still try the address of the website." },
    };

  const providers = [...new Set(servers.flatMap(({ host }) => providerOf(host) ?? []))];
  const remarks: string[] = [];
  if (servers.length > 1 && servers.some(({ host }) => host === "")) remarks.push("One record says that the domain takes no mail, but there are others. That is a mistake.");
  const numeric = servers.find(({ host }) => parseIp(host));
  if (numeric) remarks.push(`${numeric.host} is an IP address. An MX record must hold a name, so many senders ignore it.`);
  if (servers.length === 1 && providers.length === 0) remarks.push("There is one mail server. While it is down, mail waits at the sender, usually for a few days.");
  return {
    ...base, status: "found", remarks,
    records: servers.map(({ value, ttl, host }) => ({ value, ttl, meaning: providerOf(host) })),
    notice: { tone: "accent", title: providers.length ? `Mail goes to ${providers.join(" and ")}` : `Mail goes to ${servers[0].host || "no server"}` },
  };
}

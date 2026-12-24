import { ToolError } from "@/lib/tool-error";
import { makeReport, type Report } from "@/lib/report";
import { isPublicIp } from "@/server/public-ip";

export function describeVisitor(ip: string | null): Report {
  if (!ip) throw new ToolError(422, "no_address", "Your address did not reach Telisik. That is normal when it runs on your own computer.");
  const isV6 = ip.includes(":");
  if (!isPublicIp(ip))
    return makeReport(ip, {
      notice: { tone: "neutral", title: "This is a local address", text: "You reached Telisik from inside its own network, so your public address did not come along." },
      rows: [{ label: "Address", value: ip }, { label: "Version", value: isV6 ? "IPv6" : "IPv4" }],
    });
  const query = encodeURIComponent(ip);
  return makeReport(ip, {
    notice: { tone: "accent", title: "This is your public address", text: "Every site you visit sees it. With a VPN, it is the address of the VPN." },
    rows: [{ label: "Address", value: ip }, { label: "Version", value: isV6 ? "IPv6" : "IPv4" }],
    remarks: isV6
      ? ["Your connection prefers IPv6. Most likely you also have an IPv4 address, which sites without IPv6 see."]
      : ["Other devices behind the same router usually share this address. With many mobile providers, many customers share it."],
    links: [
      { label: "Who runs this network", href: `/tools/asn-lookup#q=${query}` },
      { label: "What strangers can see at this address", href: `/tools/ip-info#q=${query}` },
      { label: "The name of this address", href: `/tools/reverse-dns#q=${query}` },
    ],
  });
}

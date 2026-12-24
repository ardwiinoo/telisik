import { z } from "zod";
import { askService } from "@/server/service";
import type { IpInfo } from "./types";

const strings = z.array(z.string());
const schema = z.object({ ports: z.array(z.number()), hostnames: strings, cpes: strings, tags: strings, vulns: strings });

export async function lookUpIp(ip: string, fetcher: typeof fetch = fetch): Promise<IpInfo> {
  const { status, body } = await askService(`https://internetdb.shodan.io/${encodeURIComponent(ip)}`, { service: "Shodan InternetDB", expect: [404] }, fetcher);
  const checkedAt = new Date().toISOString();
  if (status === 404) return { status: "unknown", ip, checkedAt };
  const { ports, hostnames, cpes, tags, vulns } = schema.parse(body);
  return {
    status: "found", ip, checkedAt,
    ports: ports.sort((a, b) => a - b),
    hostnames: hostnames.sort(),
    software: cpes.map(readCpe),
    tags: tags.sort(),
    vulnerabilities: vulns.sort((a, b) => b.localeCompare(a, "en", { numeric: true })),
  };
}

/** "cpe:/a:f5:nginx:1.18.0" names a vendor, a product and sometimes a version. */
export function readCpe(cpe: string): string {
  const [vendor, product, version] = cpe.replace(/^cpe:(\/|2\.3:)[aoh]:/, "").split(":").map((part) => part.replaceAll("_", " "));
  if (!product) return cpe;
  const name = product.startsWith(vendor) ? product : `${vendor} ${product}`;
  return version && version !== "*" && version !== "-" ? `${name} ${version}` : name;
}

/**
 * Downloads the newest list of disposable email domains (CC0) for the Disposable Email Checker.
 *
 *   pnpm update:disposable-domains
 */
import { writeFileSync } from "node:fs";
import { parseDomain } from "@/lib/domain";

const SOURCE = "https://github.com/disposable-email-domains/disposable-email-domains";
const FILE = "https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/main/disposable_email_blocklist.conf";

async function main() {
  const response = await fetch(FILE);
  if (!response.ok) throw new Error(`The list answered with status ${response.status}`);
  const domains = [...new Set((await response.text()).split("\n").flatMap((line) => parseDomain(line) ?? []))].sort();
  // A list that suddenly shrinks is more likely broken than right.
  if (domains.length < 5_000) throw new Error(`Only ${domains.length} domains found`);
  const list = { source: SOURCE, license: "CC0 1.0", date: new Date().toISOString().slice(0, 10), domains: domains.join(" ") };
  writeFileSync("src/tools/disposable-email-checker/domains.json", `${JSON.stringify(list, null, 1)}\n`);
  console.log(`${domains.length} domains, ${list.date}`);
}
void main();

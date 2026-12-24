/**
 * Checks that the sites of the Username Checker still answer as expected, with an
 * account that exists and a name that nobody has.
 *
 *   pnpm check:username-sites            reports the sites that no longer work
 *   pnpm check:username-sites --remove   also takes them out of sites.json
 */
import { readFileSync, writeFileSync } from "node:fs";
import { askSite, eachAtOnce, type Site } from "@/tools/username-checker/check";

const args = process.argv.slice(2);
const file = args.find((arg) => !arg.startsWith("--")) ?? "src/tools/username-checker/sites.json";
const data = JSON.parse(readFileSync(file, "utf8")) as { sites: Site[] };
const nobody = () => `q${Math.random().toString(36).slice(2, 9)}x${Math.random().toString(36).slice(2, 6)}`;

async function main() {
  const broken = new Map<Site, string>();
  await eachAtOnce(data.sites, 40, async (site) => {
    const known = await askSite(site, site.known);
    if (known !== "found") return void broken.set(site, `existing account: ${known}`);
    const unused = await Promise.all([askSite(site, nobody()), askSite(site, nobody())]);
    if (unused.some((status) => status !== "missing")) broken.set(site, `unused names: ${unused.join(", ")}`);
  });
  for (const [site, reason] of broken) console.log(`${site.name}: ${reason}`);
  console.log(`${data.sites.length - broken.size} of ${data.sites.length} sites work`);
  if (args.includes("--remove")) {
    data.sites = data.sites.filter((site) => !broken.has(site));
    writeFileSync(file, `${JSON.stringify(data, null, 1)}\n`);
  }
}

// Slow sites can keep a connection open after the last answer.
void main().then(() => process.exit(0));

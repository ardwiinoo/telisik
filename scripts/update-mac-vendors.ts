/**
 * Downloads the public registry of MAC address blocks from IEEE for the MAC Vendor tool.
 *
 *   pnpm update:mac-vendors
 */
import { writeFileSync } from "node:fs";

const SOURCE = "https://standards-oui.ieee.org/";
const FILES = ["oui/oui.csv", "oui28/mam.csv", "oui36/oui36.csv"];

/** Registry,Assignment,Organization Name,Organization Address. Only the name can hold quotes that matter. */
const LINE = /^MA-[LMS],([0-9A-F]{6,9}),(?:"((?:[^"]|"")*)"|([^,]*)),/gm;

async function main() {
  const makers = new Map<string, string[]>();
  let blocks = 0;
  const files = await Promise.all(FILES.map(async (file) => {
    // The server refuses requests without a browser-like name.
    const response = await fetch(SOURCE + file, { headers: { "user-agent": "Mozilla/5.0 (compatible; ListUpdater/1.0)" } });
    if (!response.ok) throw new Error(`${file} answered with status ${response.status}`);
    return response.text();
  }));
  for (const [, block, quoted, plain] of files.join("\n").matchAll(LINE)) {
    const name = (quoted?.replaceAll('""', '"') ?? plain).replace(/\s+/g, " ").trim();
    makers.set(name, [...(makers.get(name) ?? []), block]);
    blocks++;
  }
  // A list that suddenly shrinks is more likely broken than right.
  if (blocks < 50_000) throw new Error(`Only ${blocks} blocks found`);
  const lines = [...makers].sort(([a], [b]) => (a < b ? -1 : 1)).map(([name, list]) => `${name}\t${list.sort().join(" ")}`);
  writeFileSync("src/tools/mac-vendor/makers.json", `${JSON.stringify({ source: SOURCE, date: new Date().toISOString().slice(0, 10), makers: lines.join("\n") }, null, 1)}\n`);
  console.log(`${blocks} blocks of ${makers.size} makers`);
}
void main();

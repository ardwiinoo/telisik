import { formatDate } from "@/lib/format";
import { makeReport, type Report } from "@/lib/report";
import { showMac } from "./mac";
import list from "./makers.json";

/** Made-up addresses that programs always use. */
const VIRTUAL: [start: string, what: string][] = [["0242", "Docker containers"], ["525400", "Virtual machines of QEMU and KVM"], ["00155D", "Virtual machines of Hyper-V"]];
const GROUPS: [start: string, what: string][] = [["FFFFFF", "All devices in the network (broadcast)"], ["01005E", "IPv4 multicast"], ["3333", "IPv6 multicast"], ["0180C2", "Messages between switches"]];
/** Blocks that IEEE split up and gave out in smaller parts. */
const SPLIT = "IEEE Registration Authority";

let makers: Map<string, string> | null = null;
function findMaker(digits: string) {
  if (!makers) {
    makers = new Map();
    for (const line of list.makers.split("\n")) {
      const [name, blocks] = line.split("\t");
      for (const block of blocks.split(" ")) makers.set(block, name);
    }
  }
  for (const length of [9, 7, 6]) {
    const name = digits.length >= length && makers.get(digits.slice(0, length));
    if (name) return { name, block: digits.slice(0, length) };
  }
  return null;
}

export function describeMac(digits: string): Report {
  const first = parseInt(digits.slice(0, 2), 16);
  const subject = showMac(digits);
  const startsWith = (list: [string, string][]) => list.find(([start]) => digits.startsWith(start))?.[1];
  if (first & 1)
    return makeReport(subject, { notice: { tone: "neutral", title: "Not one device, but a group", text: `${startsWith(GROUPS) ?? "Messages to this address reach several devices"}. Such an address has no maker.` } });
  if (first & 2) {
    const program = startsWith(VIRTUAL);
    return makeReport(subject, {
      notice: { tone: "neutral", title: program ? "Made up by software" : "A made-up address", text: program ? `${program} use addresses like this.` : "The device chose it itself, so it does not tell the maker. Phones and laptops do this on Wi-Fi to avoid being followed." },
      remarks: program ? [] : ["To find the real address, look in the settings of the device, under About or Hardware."],
    });
  }

  const found = findMaker(digits);
  if (!found) return makeReport(subject, { notice: { tone: "neutral", title: "No maker is registered", text: `The address may be made up, or the block was given out after ${formatDate(list.date)}, the date of our list.` } });
  const { name, block } = found;
  if (name === SPLIT)
    return makeReport(subject, { notice: { tone: "neutral", title: "Shared by several makers", text: digits.length < 9 ? "This block was split. Enter at least nine digits to find the maker." : "This part of the block is not registered." } });
  return makeReport(subject, {
    notice: name === "Private" ? { tone: "neutral", title: "The maker wants to stay unnamed", text: "The block is registered, but the owner paid to keep the name private." } : { tone: "accent", title: name },
    rows: [{ label: "Block", value: showMac(block) }, { label: "Addresses in it", value: (16 ** (12 - block.length)).toLocaleString("en-US") }, ...(startsWith(VIRTUAL) ? [{ label: "Used for", value: startsWith(VIRTUAL)! }] : []), { label: "Registry as of", value: formatDate(list.date) }],
    remarks: ["This is the maker of the network chip or device. It can differ from the brand on the case."],
  });
}

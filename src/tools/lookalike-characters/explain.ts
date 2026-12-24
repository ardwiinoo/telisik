import { plural } from "@/lib/format";
import { hasPublicEnding } from "@/lib/public-ending";
import { InputError, type TextResult } from "@/lib/text-tool";
import { levelFrom, type Judgement } from "@/lib/verdict";
import { findImitation, type Imitation } from "@/tools/lookalike-domains/brands";
import { decodeNames, inspect, isLetter } from "./lookalikes";

const MAX_HOSTS = 200;
/** The names of websites in a text, also when they are written in other letters. */
const hostsIn = (text: string) => Array.from(text.matchAll(/[\p{L}\p{N}\p{M}\p{Cf}-]+(?:\.[\p{L}\p{N}\p{M}\p{Cf}-]+)+/gu), ([host]) => host.toLowerCase()).slice(0, MAX_HOSTS);

function findKnownName(text: string): Imitation | null {
  for (const host of hostsIn(text)) {
    const imitation = hasPublicEnding(inspect(host).plain) ? findImitation(host) : null;
    if (imitation) return imitation;
  }
  return null;
}

function judge(count: number, imitation: Imitation | null): Judgement {
  const level = levelFrom({ danger: imitation !== null, caution: count > 0 });
  const found = count > 0 ? [`${plural(count, "character")} ${count === 1 ? "is" : "are"} hidden or only ${count === 1 ? "looks" : "look"} like an ordinary letter`] : [];
  if (imitation) return { level, title: `This imitates ${imitation.name}`, reasons: [...found, `The official address of ${imitation.name} is ${imitation.official}`], advice: "Do not open it, and enter nothing there." };
  if (count > 0) return { level, title: `${plural(count, "suspicious character")} found`, reasons: found, advice: "In a link or a sender's name, treat it as an imitation. This text is not what it looks like." };
  return { level, title: "No lookalike characters found", reasons: ["Every letter is what it looks like"], advice: "Still read a web address letter by letter. This is no guarantee, because a wrong name can also be written in ordinary letters." };
}

export function findLookalikes(input: string): TextResult {
  if (!input.trim()) throw new InputError("Enter a text, a domain name or a link.");
  const text = decodeNames(input);
  const { plain, findings } = inspect(text);
  const notice = judge(findings.length, findKnownName(text));
  const values = text === input ? [] : [{ label: "Decoded name", value: text }];
  if (findings.length === 0) return { notice, values };
  return {
    notice,
    values: [...values, { label: "What it imitates", value: plain }],
    lists: [
      {
        title: "Characters",
        what: "character",
        items: findings.map(({ char, code, note, position }) => ({ value: isLetter(char) || char.normalize("NFKC") !== char ? `${char} ${code}` : code, note: `${note}, character ${position}` })),
      },
    ],
  };
}

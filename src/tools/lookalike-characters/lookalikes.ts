import { decodeLabel } from "./punycode";

/** Letters that look the same as a Latin one in most fonts: pairs of the letter and what it imitates. */
const LETTERS: Record<string, string> = {
  Cyrillic: "аaеeоoрpсcуyхxіiјjѕsһhԁdԛqԝwӏlкkАAВBЕEЗ3ІIЈJКKМMНHОOРPСCЅSТTУYХXԌGԚQԜW",
  Greek: "αaοoνvιiρpυuκkϲcϳjΑAΒBΕEΖZΗHΙIΚKΜMΝNΟOΡPΤTΥYΧXϹC",
  Armenian: "օoոnսuհhցgզqՕOՍUԼL",
  "Latin variant": "ɑaɡgıi",
};
const IMITATIONS = new Map(
  Object.entries(LETTERS).flatMap(([script, pairs]) => {
    const chars = Array.from(pairs);
    return chars.flatMap((char, i) => (i % 2 === 0 ? [[char, { script, plain: chars[i + 1] }] as const] : []));
  }),
);

const INVISIBLE: Record<number, string> = {
  0xad: "Soft hyphen", 0x34f: "Combining grapheme joiner", 0x61c: "Arabic letter mark", 0x115f: "Hangul filler", 0x1160: "Hangul filler", 0x180e: "Mongolian vowel separator",
  0x200b: "Zero width space", 0x200c: "Zero width non-joiner", 0x200d: "Zero width joiner", 0x200e: "Left-to-right mark", 0x200f: "Right-to-left mark",
  0x202a: "Left-to-right embedding", 0x202b: "Right-to-left embedding", 0x202c: "End of direction change", 0x202d: "Left-to-right override", 0x202e: "Right-to-left override",
  0x2060: "Word joiner", 0x2061: "Invisible function mark", 0x2062: "Invisible times", 0x2063: "Invisible separator", 0x2064: "Invisible plus",
  0x2066: "Left-to-right isolate", 0x2067: "Right-to-left isolate", 0x2068: "Direction isolate", 0x2069: "End of direction isolate", 0x3164: "Hangul filler", 0xfeff: "Zero width no-break space", 0xffa0: "Hangul filler",
};

export type Finding = { char: string; code: string; position: number; note: string };
export type Inspection = { /** The text as it reads in plain letters. */ plain: string; findings: Finding[] };

export const isLetter = (char: string) => /[\p{L}\p{N}\p{M}]/u.test(char);
const isLatin = (char: string) => /[a-z]/i.test(char);
/** Full-width and mathematical letters are ordinary letters in disguise. */
const isStyled = (code: number) => (code >= 0xff01 && code <= 0xff5e) || (code >= 0x1d400 && code <= 0x1d7ff);

export function inspect(text: string): Inspection {
  const chars = Array.from(text);
  // A real Russian or Greek text also has letters that look like no Latin one.
  const realScripts = new Set(
    ["Cyrillic", "Greek", "Armenian"].filter((script) => {
      const inScript = new RegExp(`\\p{Script=${script}}`, "u");
      return chars.some((char) => inScript.test(char) && !IMITATIONS.has(char));
    }),
  );

  const findings: Finding[] = [];
  const plain = [...chars];
  const report = (index: number, note: string, replacement: string) => {
    const code = `U+${chars[index].codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`;
    findings.push({ char: chars[index], code, position: index + 1, note });
    plain[index] = replacement;
  };

  for (let start = 0; start < chars.length; ) {
    let end = start;
    while (end < chars.length && isLetter(chars[end])) end++;
    if (end === start) {
      checkInvisible(start);
      start++;
      continue;
    }
    const word = chars.slice(start, end);
    const isMixed = word.some(isLatin);
    // "аррӏе.com": a name in one script in front of an ending in another.
    const isInAddress = chars[end] === "." && isLatin(chars[end + 1] ?? "") && word.every((char) => IMITATIONS.has(char));
    word.forEach((char, offset) => {
      const imitation = IMITATIONS.get(char);
      const code = char.codePointAt(0)!;
      if (isStyled(code)) report(start + offset, `styled form of "${char.normalize("NFKC")}"`, char.normalize("NFKC"));
      else if (imitation && (isMixed || isInAddress || (word.every((c) => IMITATIONS.has(c)) && !realScripts.has(imitation.script))))
        report(start + offset, `${imitation.script}, looks like "${imitation.plain}"`, imitation.plain);
    });
    start = end;
  }

  function checkInvisible(index: number) {
    const code = chars[index].codePointAt(0)!;
    const isTag = code >= 0xe0000 && code <= 0xe007f;
    const name = INVISIBLE[code] ?? (isTag ? "Invisible tag" : null);
    if (isStyled(code)) return report(index, `styled form of "${chars[index].normalize("NFKC")}"`, chars[index].normalize("NFKC"));
    if (!name) return;
    const before = chars[index - 1] ?? "";
    // Emoji and some scripts need joiners, and flags need tags, so those are normal there.
    const isNeeded = (code === 0x200c || code === 0x200d || isTag) && before !== "" && !/[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Nd}\p{Z}\p{P}\p{Cc}]/u.test(before);
    if (!isNeeded) report(index, name, "");
  }

  return { plain: plain.join(""), findings: findings.sort((a, b) => a.position - b.position) };
}

/** Turns the xn-- parts of domain names into the letters people see. */
export const decodeNames = (text: string) => text.replace(/(?<![\w-])xn--[a-z0-9-]{1,59}/gi, (label) => decodeLabel(label) ?? label);

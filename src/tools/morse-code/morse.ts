import { InputError, someOf, type TextResult } from "@/lib/text-tool";

// ITU-R M.1677-1, with the punctuation that is in common use besides it.
const CODES: Record<string, string> = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--",
  N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..",
  0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----.",
  ".": ".-.-.-", ",": "--..--", "?": "..--..", "'": ".----.", "!": "-.-.--", "/": "-..-.", "(": "-.--.", ")": "-.--.-", "&": ".-...",
  ":": "---...", ";": "-.-.-.", "=": "-...-", "+": ".-.-.", "-": "-....-", _: "..--.-", '"': ".-..-.", "@": ".--.-.", É: "..-..",
};
const LETTERS = new Map(Object.entries(CODES).map(([letter, code]) => [code, letter]));

export function encodeMorse(text: string): TextResult {
  const unknown: string[] = [];
  const words = text.toUpperCase().trim().split(/\s+/).map((word) =>
    Array.from(word).flatMap((char) => {
      if (Object.hasOwn(CODES, char)) return CODES[char];
      unknown.push(char);
      return [];
    }).join(" "),
  );
  const value = words.filter(Boolean).join(" / ");
  if (!value) throw new InputError("None of these characters has a Morse code. It covers A to Z, digits and common punctuation.");
  return {
    notice: unknown.length > 0 ? { title: "Some characters have no Morse code", text: `Left out: ${someOf(unknown)}` } : undefined,
    values: [{ label: "Morse code", value }],
  };
}

export function decodeMorse(input: string): TextResult {
  // People and phones write dots and dashes in many ways.
  const text = input.trim().replace(/…/g, "...").replace(/[·•∙*]/g, ".").replace(/[–—−_]/g, "-");
  const wrong = /[^.\-/|\s]/u.exec(text);
  if (wrong) throw new InputError(`"${wrong[0]}" is not Morse code. Use dots, dashes, a space between letters and / between words.`);
  const unknown: string[] = [];
  const words = text.split(/\s*[/|\n]\s*|\s{3,}/).map((word) =>
    word.split(/\s+/).filter(Boolean).map((code) => {
      const letter = LETTERS.get(code);
      if (!letter) unknown.push(code);
      return letter ?? "\ufffd";
    }).join(""),
  );
  const value = words.filter(Boolean).join(" ");
  if (!value) throw new InputError("There is nothing to decode yet.");
  return {
    notice: unknown.length > 0 ? { title: "Some codes are unknown", text: `Shown as \ufffd: ${[...new Set(unknown)].slice(0, 8).map((code) => code.slice(0, 20)).join(", ")}. Check the spaces between letters.` } : undefined,
    values: [{ label: "Text", value }],
  };
}

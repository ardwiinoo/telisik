import type { TextResult } from "@/lib/text-tool";

/** Moves every letter 13 places. Doing it twice gives the text back. */
export const rot13 = (text: string): TextResult => ({
  values: [
    {
      label: "ROT13",
      value: text.replace(/[a-z]/gi, (char) => String.fromCharCode(char.charCodeAt(0) + (char.toLowerCase() < "n" ? 13 : -13))),
    },
  ],
});

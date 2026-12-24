import { InputError } from "@/lib/text-tool";

/** A mode is a number from 0 to 0o7777: special bits, then owner, group and others. */
export const WHO = [
  { id: "u", name: "Owner", shift: 6 },
  { id: "g", name: "Group", shift: 3 },
  { id: "o", name: "Others", shift: 0 },
];
export const RIGHTS = [
  { id: "r", name: "Read", bit: 4 },
  { id: "w", name: "Write", bit: 2 },
  { id: "x", name: "Run", bit: 1 },
];
export const SPECIAL = [
  { bit: 0o4000, name: "Run as the owner (setuid)", shift: 6, letter: "s" },
  { bit: 0o2000, name: "Run as the group (setgid)", shift: 3, letter: "s" },
  { bit: 0o1000, name: "Only owners may delete (sticky)", shift: 0, letter: "t" },
];

export const toOctal = (mode: number) => mode.toString(8).padStart(3, "0");

export const toSymbolic = (mode: number) =>
  WHO.map(({ shift }) => {
    const special = SPECIAL.find((item) => item.shift === shift)!;
    const canRun = Boolean(mode & (1 << shift));
    const last = mode & special.bit ? (canRun ? special.letter : special.letter.toUpperCase()) : canRun ? "x" : "-";
    return `${mode & (4 << shift) ? "r" : "-"}${mode & (2 << shift) ? "w" : "-"}${last}`;
  }).join("");

/** Takes 755, 0755, rwxr-xr-x, a line of `ls -l`, or u=rwx,go=rx. */
export function parseMode(input: string): number {
  const text = input.trim().replace(/^chmod\s+/, "").split(/\s/, 1)[0];
  if (/^0?[0-7]{3,4}$/.test(text)) return parseInt(text, 8) & 0o7777;

  const letters = /^[-dlbcps]?((?:[r-][w-][xsS-]){2}[r-][w-][xtT-])[+@.]?$/.exec(text)?.[1];
  if (letters)
    return WHO.reduce((mode, { shift }, index) => {
      const [read, write, run] = letters.slice(index * 3, index * 3 + 3);
      const special = SPECIAL.find((item) => item.shift === shift)!;
      return mode | (read === "r" ? 4 << shift : 0) | (write === "w" ? 2 << shift : 0) | (/[xst]/.test(run) ? 1 << shift : 0) | (/[st]/i.test(run) ? special.bit : 0);
    }, 0);

  if (/^[ugoa]*=[rwxst]*(?:,[ugoa]*=[rwxst]*)*$/.test(text)) {
    let mode = 0;
    for (const part of text.split(",")) {
      const [who, rights] = part.split("=");
      for (const { id, shift } of WHO) {
        if (who && !who.includes(id) && !who.includes("a")) continue;
        mode &= ~(7 << shift);
        for (const right of RIGHTS) if (rights.includes(right.id)) mode |= right.bit << shift;
        const special = SPECIAL.find((item) => item.shift === shift)!;
        if (rights.includes(special.letter)) mode |= special.bit;
      }
    }
    return mode;
  }
  if (/^[ugoa]*[+-][rwxst]+/.test(text)) throw new InputError("This changes rights that a file already has, so the result depends on the file. Enter all rights, such as 755.");
  throw new InputError("This is not a mode. Enter one such as 755, rwxr-xr-x or u=rwx,go=rx.");
}

/** What deserves a second look, the most serious first. */
export function findWarning(mode: number): { title: string; text: string } | null {
  if (mode & 0o2 && !(mode & 0o1000)) return { title: "Everyone may write", text: "Any user or program on the system can change this file. If a guide told you to use 777, look for the right owner instead." };
  if (mode & 0o4000) return { title: "Runs with the rights of its owner", text: "If root owns this file, a mistake in it gives anyone root access. Few programs need this." };
  return null;
}

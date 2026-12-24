/** What usernames on most sites look like. Every character is safe inside a web address. */
const USERNAME = /^[a-z0-9_](?:[a-z0-9_.-]{0,28}[a-z0-9_-])?$/i;

/** Takes a username with or without "@". */
export function parseUsername(input: string): string | null {
  const name = input.trim().replace(/^@/, "");
  return USERNAME.test(name) ? name : null;
}

export const INVALID_USERNAME = "Enter a username of at most 30 letters, digits, dots, hyphens or underscores, without spaces.";

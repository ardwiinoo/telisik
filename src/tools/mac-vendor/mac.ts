/** The longest block that IEEE gives out. The rest numbers the device, so it is never sent. */
const MAX_DIGITS = 9;

/** Takes a MAC address in any notation, or its start, and returns only the digits that name the maker. */
export function parseMac(input: string): string | null {
  const text = input.trim();
  const groups = text.split(/[:-]/);
  // Some systems leave out zeros: 0:1b:63:84:45:e6.
  const digits = groups.length === 6 && groups.every((group) => /^[0-9a-f]{1,2}$/i.test(group)) ? groups.map((group) => group.padStart(2, "0")).join("") : text.replace(/[:.\s-]/g, "");
  return /^([0-9a-f]{6,12}|[0-9a-f]{16})$/i.test(digits) ? digits.slice(0, MAX_DIGITS).toUpperCase() : null;
}

export const INVALID_MAC = "Enter a MAC address such as 00:1B:63:84:45:E6, or at least its first six digits.";
export const showMac = (digits: string) => digits.match(/.{1,2}/g)!.join(":");

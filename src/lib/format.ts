const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const time = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });

/** "24 Dec 2026", or the text itself when it is not a date. */
export const formatDate = (text: string) => (Number.isNaN(Date.parse(text)) ? text : date.format(new Date(text)));
export const formatTime = (text: string) => (Number.isNaN(Date.parse(text)) ? text : `${time.format(new Date(text))} UTC`);

export const plural = (count: number, one: string, many = `${one}s`) => `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;

export function countryName(code: string): string {
  try {
    return new Intl.DisplayNames("en", { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

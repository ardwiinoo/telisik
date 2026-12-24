export type Fields = {
  words: string;
  phrase: string;
  exclude: string;
  site: string;
  fileType: string;
  inTitle: string;
  inUrl: string;
  after: string;
  before: string;
};
type Field = keyof Fields;

export const EMPTY: Fields = {
  words: "", phrase: "", exclude: "", site: "", fileType: "", inTitle: "", inUrl: "", after: "", before: "",
};

export const ENGINES = {
  google: { name: "Google", search: "https://www.google.com/search?q=", unsupported: [] as Field[] },
  // https://support.microsoft.com/topic/advanced-search-keywords-ea595928-5d63-4a0b-9c6b-0b769865e78a
  bing: { name: "Bing", search: "https://www.bing.com/search?q=", unsupported: ["inUrl", "after", "before"] as Field[] },
} as const;
export type Engine = keyof typeof ENGINES;

const words = (text: string) => text.split(/[\s"]+/).filter(Boolean);
const prefixed = (prefix: string, text: string) => words(text).map((word) => prefix + word);

const WRITERS: Record<Field, (text: string) => string[]> = {
  words,
  phrase: (text) => {
    const phrase = words(text).join(" ");
    return phrase ? [`"${phrase}"`] : [];
  },
  exclude: (text) => words(text).map((word) => `-${word.replace(/^-+/, "")}`).filter((word) => word !== "-"),
  site: (text) =>
    prefixed("site:", text.trim().replace(/^[a-z]+:\/\//i, "").replace(/[/?#]+$/, "")).slice(0, 1),
  fileType: (text) => prefixed("filetype:", text.replace(/\./g, " ")).slice(0, 1),
  inTitle: (text) => prefixed("intitle:", text),
  inUrl: (text) => prefixed("inurl:", text),
  after: (text) => prefixed("after:", text),
  before: (text) => prefixed("before:", text),
};

/** Builds the query and lists filled-in fields the engine does not support. */
export function buildQuery(fields: Fields, engine: Engine): { query: string; leftOut: Field[] } {
  const leftOut: Field[] = [];
  const terms: string[] = [];
  for (const field of Object.keys(WRITERS) as Field[]) {
    const written = WRITERS[field](fields[field]);
    if (written.length === 0) continue;
    if (ENGINES[engine].unsupported.includes(field)) leftOut.push(field);
    else terms.push(...written);
  }
  return { query: terms.join(" "), leftOut };
}

export const searchUrl = (query: string, engine: Engine) =>
  ENGINES[engine].search + encodeURIComponent(query);

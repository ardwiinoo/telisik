import type { Judgement } from "@/lib/verdict";

type Link = { label: string; href: string };
export type Check = {
  id: string;
  title: string;
  /** How to find out. */
  how: string;
  /** What a bad answer looks like. */
  wrong: string;
  /** One bad answer here is reason enough not to pay. */
  isSerious?: true;
  links?: Link[];
};
export type Answer = "fine" | "wrong";

/** The official links were opened on this date. */
export const CHECKED_ON = "24 December 2026";

export const CHECKS: Check[] = [
  {
    id: "account", isSerious: true,
    title: "The bank account is not reported",
    how: "Look the account number up before you transfer. No report is not proof, because new accounts have none yet.",
    wrong: "It was reported, or it is in the name of a person who has nothing to do with the shop.",
    links: [{ label: "Look it up on CekRekening (Komdigi)", href: "https://cekrekening.id/" }],
  },
  {
    id: "platform", isSerious: true,
    title: "You pay inside the marketplace",
    how: "A marketplace holds the money until the goods arrive. That only works when you pay in its app.",
    wrong: "The seller wants a direct transfer, or sends you a payment link in the chat.",
  },
  {
    id: "address", isSerious: true,
    title: "The web address is the right one",
    how: "Read the domain from the right, letter by letter. The name just before the ending is the real one.",
    wrong: "It resembles a known brand, has extra words such as promo or official, or an odd ending.",
    links: [{ label: "Check for imitations", href: "/tools/lookalike-domains" }, { label: "Find hidden lookalike letters", href: "/tools/lookalike-characters" }],
  },
  {
    id: "age",
    title: "The website has existed for a while",
    how: "Check how old the domain is. Fake shops rarely last longer than a few months.",
    wrong: "It is only weeks old, but the shop says it has sold for years.",
    links: [{ label: "Check the age", href: "/tools/domain-age" }, { label: "See how it looked before", href: "/tools/web-archive" }],
  },
  {
    id: "price",
    title: "The price is believable",
    how: "Compare with three other shops. Fakes offer popular goods far below that, for today only.",
    wrong: "It is much cheaper than everywhere else, or you are told to hurry.",
  },
  {
    id: "reviews",
    title: "Others have bought there",
    how: "Search the name of the shop with the word penipuan or scam. Read reviews outside the shop's own page.",
    wrong: "There are complaints, no trace at all, or many short reviews from the same days. On Instagram, comments are switched off.",
  },
  {
    id: "photos",
    title: "The photos are its own",
    how: "Search for a product photo. Ask the seller for a new picture with today's date on a piece of paper.",
    wrong: "The photos belong to another shop, or the seller refuses to make a new one.",
    links: [{ label: "Search with a picture (Google Lens)", href: "https://lens.google.com/" }],
  },
  {
    id: "contact",
    title: "You can reach a real business",
    how: "Look the address up on a map and call the number. A company in Indonesia can also be in the state registers.",
    wrong: "There is only a WhatsApp number, or the address is an empty lot or someone else's.",
    links: [
      { label: "Google Maps", href: "https://www.google.com/maps" },
      { label: "Registered online services (Komdigi)", href: "https://pse.komdigi.go.id/home" },
    ],
  },
  {
    id: "returns",
    title: "It says what happens when something goes wrong",
    how: "Look for terms about returns and refunds, and read them.",
    wrong: "There are none, or they are copied and name another shop.",
  },
  {
    id: "extra", isSerious: true,
    title: "Nobody asks for more money or codes",
    how: "Think of what happened after your first message.",
    wrong: "After the first payment comes a tax, insurance or customs fee, or someone asks for a code from your phone.",
  },
];

export function adviceFor(answers: ReadonlyMap<string, Answer>): Judgement {
  const wrong = CHECKS.filter(({ id }) => answers.get(id) === "wrong");
  const open = CHECKS.length - answers.size;
  const unfinished = open > 0 ? [`${open} of ${CHECKS.length} points not checked yet`] : [];
  const reasons = [...wrong.map(({ title }) => `Not right: ${title.charAt(0).toLowerCase()}${title.slice(1)}`), ...unfinished];
  if (answers.size === 0) return { level: "neutral", title: "Not checked yet", reasons: [], advice: "Go through the points below before you pay. It takes about ten minutes." };
  if (wrong.some(({ isSerious }) => isSerious)) return { level: "danger", title: "Do not pay", reasons, advice: "Buy it somewhere else. At least one answer is typical of a fake shop." };
  if (wrong.length > 1) return { level: "caution", title: "Better not pay", reasons, advice: "Buy it somewhere else. One of these can have an innocent reason, several together rarely do." };
  if (wrong.length === 1) return { level: "caution", title: "Be careful", reasons, advice: "Ask the shop about it, and pay only in a way that lets you get your money back." };
  if (open > 0) return { level: "caution", title: "Nothing wrong so far", reasons, advice: "Finish the other checks before you pay." };
  return { level: "safe", title: "Nothing wrong found", reasons: [`All ${CHECKS.length} points are fine`], advice: "Keep the chat, the receipt and the page as proof until the goods arrive. This is a good sign, not a guarantee." };
}

export const asText = (answers: ReadonlyMap<string, Answer>) =>
  [adviceFor(answers).title, "", ...CHECKS.map(({ id, title }) => `[${answers.get(id) === "fine" ? "ok" : answers.get(id) === "wrong" ? "WRONG" : "not checked"}] ${title}`)].join("\n");

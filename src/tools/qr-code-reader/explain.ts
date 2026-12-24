import type { Judgement } from "@/lib/verdict";
import { makeReport, type Report } from "@/lib/report";
import { decodeNames, inspect } from "@/tools/lookalike-characters/lookalikes";
import { findImitation } from "@/tools/lookalike-domains/brands";
import { isShortLink } from "@/tools/job-offer-checker/address-rules";
import { parseDomain } from "@/lib/domain";
import { toolHref } from "@/tools/registry";
import { readPayment, type Payment } from "./qris";

type Row = { label: string; value: string };
/** For codes that are explained but not judged: nothing in them shows who made them. */
const info = (title: string, text: string): Judgement => ({ level: "neutral", title, reasons: [text] });
type Parts = Omit<Report, "subject" | "checkedAt">;

/** Shown in full and never opened. */
const content = (text: string): Row => ({ label: "Content", value: text });

/** Splits "S:name;P:secret;" where a backslash keeps the next character as it is. */
function readPairs(text: string): Map<string, string> {
  const pairs = new Map<string, string>();
  for (const [part] of text.matchAll(/(?:\\.|[^;\\])+/g)) {
    const split = part.indexOf(":");
    if (split > 0) pairs.set(part.slice(0, split).toUpperCase(), part.slice(split + 1).replace(/\\(.)/g, "$1"));
  }
  return pairs;
}

function explainLink(text: string): Parts {
  const url = new URL(text);
  const host = decodeNames(url.hostname);
  return {
    notice: judgeLink(url, host),
    rows: [content(text), { label: "Domain", value: host }],
    links: [
      { label: "Open it in a remote browser with URL Scanner", href: toolHref("url-scanner", text) },
      { label: "See where a short link leads", href: toolHref("short-link-expander", text) },
      ...(parseDomain(url.hostname) ? [{ label: "See how old the domain is", href: toolHref("domain-age", parseDomain(url.hostname)!) }] : []),
    ],
  };
}

function judgeLink(url: URL, host: string): Judgement {
  const imitation = findImitation(url.hostname);
  const isProgram = /\.(?:apk|xapk|apks|exe|msi|scr)$/i.test(url.pathname);
  const doubts = [
    ...(inspect(host).findings.length > 0 ? ["It has letters that only look like ordinary ones"] : []),
    ...(url.username ? [`The part before the @ is only decoration. The link goes to ${host}`] : []),
    ...(isShortLink(url.hostname) ? ["It is a short link, which hides where it leads"] : []),
    ...(url.protocol === "http:" ? ["The connection is not encrypted"] : []),
  ];
  if (imitation) return { level: "danger", title: "This link imitates another name", reasons: [`It resembles ${imitation.name}, whose official address is ${imitation.official}`, ...doubts], advice: "Do not open it." };
  if (isProgram) return { level: "danger", title: "This link downloads a program", reasons: ["The address ends in the name of a program", ...doubts], advice: "Do not install apps from a QR code. Use the official app shop." };
  if (doubts.length > 0) return { level: "caution", title: `A link to ${host}`, reasons: doubts, advice: "Look closer with the tools below before you open it, and enter nothing there until you are sure." };
  return { level: "safe", title: `A link to ${host}`, reasons: ["It imitates no well-known name, and hides nothing in the address"], advice: "Check that it is the site you expect, because a sticker can be put over the real code. This result is no guarantee." };
}

function explainPayment(text: string, payment: Payment): Parts {
  const { isQris, isIntact, isDynamic, merchant, city, amount, currency, merchantId, provider } = payment;
  const rows: Row[] = [
    { label: "Merchant", value: merchant },
    ...(city ? [{ label: "City", value: city }] : []),
    { label: "Amount", value: amount ? `${currency} ${Number(amount).toLocaleString("en-US")}` : "you enter it yourself" },
    { label: "Used", value: isDynamic ? "for one payment" : "again and again, such as a printed code" },
    ...(merchantId ? [{ label: "Merchant ID", value: merchantId }] : []),
    ...(provider ? [{ label: "Provider", value: provider }] : []),
    content(text),
  ];
  if (!isIntact)
    return { notice: { level: "danger", title: "Do not pay this code", reasons: ["Its checksum is wrong, so it was changed or read incorrectly"], advice: "Ask the shop for another way to pay." }, rows };
  return {
    notice: info(`${isQris ? "A QRIS payment" : "A payment"} to ${merchant}`, "Compare this name with the shop, and again in your banking app before you confirm. Fraudsters put stickers with their own code over the real one."),
    rows,
    remarks: isQris ? [] : ["This is a payment code from outside the Indonesian QRIS system."],
  };
}

function explainWifi(text: string): Parts {
  const pairs = readPairs(text.slice(5));
  const isOpen = !pairs.get("P") || /^nopass$/i.test(pairs.get("T") ?? "nopass");
  return {
    notice: info(`Joins the Wi-Fi network ${pairs.get("S") ?? "without a name"}`, "Join only when you know who runs it. The owner of a network can see which sites you visit."),
    rows: [
      { label: "Network", value: pairs.get("S") ?? "not given" },
      { label: "Security", value: isOpen ? "none" : pairs.get("T")! },
      ...(isOpen ? [] : [{ label: "Password", value: pairs.get("P")! }]),
    ],
    remarks: [...(isOpen ? ["The network has no password, so others nearby can listen in on what is not encrypted."] : []), ...(pairs.get("H")?.toLowerCase() === "true" ? ["The network is hidden, so it does not show up in the list of networks."] : [])],
  };
}

const CARD: Record<string, string> = { FN: "Name", N: "Name", ORG: "Company", TITLE: "Job", TEL: "Phone", EMAIL: "Email", URL: "Website", ADR: "Address", NOTE: "Note" };
function explainContact(text: string): Parts {
  const isShort = /^mecard:/i.test(text);
  const lines: [string, string][] = isShort
    ? [...readPairs(text.slice(7))]
    : text.split(/\r?\n/).flatMap((line): [string, string][] => {
        const [, name, value] = /^(?:item\d+\.)?([A-Z]+)(?:;[^:]*)?:(.*)$/i.exec(line) ?? [];
        return name ? [[name.toUpperCase(), value.replace(/\\([,;\\])/g, "$1").replace(/;+/g, " ").trim()]] : [];
      });
  const hasFullName = lines.some(([name]) => name === "FN");
  const rows = lines.filter(([name, value]) => CARD[name] && value && !(name === "N" && hasFullName)).map(([name, value]) => ({ label: CARD[name], value }));
  return { notice: info("A contact", "Anyone can write any name in it. Check a phone number or account on the official site before you trust it."), rows };
}

const SCHEMES: Record<string, [title: string, text: string]> = {
  "tel:": ["Calls a phone number", "Some numbers cost a lot. Check who it belongs to first."],
  "sms:": ["Writes a text message", "Read it before you send it. It can order a paid service or confirm something in your name."],
  "smsto:": ["Writes a text message", "Read it before you send it. It can order a paid service or confirm something in your name."],
  "mailto:": ["Writes an email", "Read it before you send it."],
  "geo:": ["A place on the map", "It only holds coordinates."],
  "bitcoin:": ["A payment in Bitcoin", "Such a payment cannot be undone. Shops that accept nothing else are often fake."],
  "ethereum:": ["A payment in Ethereum", "Such a payment cannot be undone. Shops that accept nothing else are often fake."],
};

function explainOther(text: string): Parts {
  const scheme = /^[a-z][a-z0-9+.-]*:/i.exec(text)?.[0].toLowerCase() ?? "";
  if (scheme === "otpauth:")
    return {
      notice: { level: "caution", title: "The key of a two-step login", reasons: ["Whoever has this code can make your one-time codes"], advice: "Do not share the picture, and delete it when you no longer need it." },
      rows: [content(text)],
      links: [{ label: "Get its codes with TOTP Codes", href: "/tools/totp-codes" }],
    };
  if (SCHEMES[scheme]) return { notice: info(SCHEMES[scheme][0], SCHEMES[scheme][1]), rows: [content(text)] };
  if (scheme && !/^https?:$/.test(scheme) && /^[a-z][a-z0-9+.-]*:\S+$/i.test(text) && !/^\w+:\d+$/.test(text))
    return { notice: info("Opens an app", `It starts whichever app handles "${scheme}" on your phone. Scan it only inside the app it is meant for.`), rows: [content(text)] };
  return { notice: info("Plain text", "It does nothing by itself."), rows: [content(text)] };
}

export function explainCode(text: string): Report {
  const payment = readPayment(text);
  const parts = payment
    ? explainPayment(text, payment)
    : /^https?:\/\//i.test(text) && URL.canParse(text)
      ? explainLink(text)
      : /^wifi:/i.test(text)
        ? explainWifi(text)
        : /^(?:mecard:|begin:vcard)/i.test(text)
          ? explainContact(text)
          : explainOther(text);
  return makeReport("QR code", parts);
}

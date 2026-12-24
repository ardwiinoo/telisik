import { makeReport, type Report } from "@/lib/report";
import { decodeNames, inspect } from "@/tools/lookalike-characters/lookalikes";
import { findImitation } from "@/tools/lookalike-domains/brands";
import { parseDomain } from "@/lib/domain";
import { toolHref } from "@/tools/registry";
import { readPayment, type Payment } from "./qris";

type Row = { label: string; value: string };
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
  const imitation = findImitation(url.hostname);
  const remarks = [
    ...(url.protocol === "http:" ? ["The connection is not encrypted. Do not enter anything there."] : []),
    ...(url.username ? [`The part before the @ is only decoration. The link goes to ${host}.`] : []),
    ...(/\.(?:apk|xapk|apks|exe|msi|scr)$/i.test(url.pathname) ? ["It downloads a program. Do not install apps from a QR code."] : []),
  ];
  const domain = parseDomain(url.hostname);
  const isSuspicious = imitation !== null || inspect(host).findings.length > 0;
  return {
    notice: isSuspicious
      ? { tone: "danger", title: "This link imitates another name", text: imitation ? `It resembles ${imitation.name}, whose official address is ${imitation.official}. Do not open it.` : "It has letters that only look like ordinary ones. Do not open it." }
      : { tone: "neutral", title: `A link to ${host}`, text: "Is that the site you expect? A sticker can be put over the real code, so check the name before you open it." },
    rows: [content(text), { label: "Domain", value: host }],
    remarks,
    links: [
      { label: "Open it in a remote browser with URL Scanner", href: toolHref("url-scanner", text) },
      { label: "See where a short link leads", href: toolHref("short-link-expander", text) },
      ...(domain ? [{ label: "See how old the domain is", href: toolHref("domain-age", domain) }] : []),
    ],
  };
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
    return { notice: { tone: "danger", title: "Do not pay this code", text: "Its checksum is wrong, so it was changed or read incorrectly. Ask the shop for another way to pay." }, rows };
  return {
    notice: { tone: "neutral", title: `${isQris ? "A QRIS payment" : "A payment"} to ${merchant}`, text: "Compare this name with the shop, and again in your banking app before you confirm. Fraudsters put stickers with their own code over the real one." },
    rows,
    remarks: isQris ? [] : ["This is a payment code from outside the Indonesian QRIS system."],
  };
}

function explainWifi(text: string): Parts {
  const pairs = readPairs(text.slice(5));
  const isOpen = !pairs.get("P") || /^nopass$/i.test(pairs.get("T") ?? "nopass");
  return {
    notice: { tone: "neutral", title: `Joins the Wi-Fi network ${pairs.get("S") ?? "without a name"}`, text: "Join only when you know who runs it. The owner of a network can see which sites you visit." },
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
  return { notice: { tone: "neutral", title: "A contact", text: "Anyone can write any name in it. Check a phone number or account on the official site before you trust it." }, rows };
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
      notice: { tone: "danger", title: "The key of a two-step login", text: "Whoever has this code can make your one-time codes. Do not share the picture, and delete it when you no longer need it." },
      rows: [content(text)],
      links: [{ label: "Get its codes with TOTP Codes", href: "/tools/totp-codes" }],
    };
  if (SCHEMES[scheme]) return { notice: { tone: "neutral", title: SCHEMES[scheme][0], text: SCHEMES[scheme][1] }, rows: [content(text)] };
  if (scheme && !/^https?:$/.test(scheme) && /^[a-z][a-z0-9+.-]*:\S+$/i.test(text) && !/^\w+:\d+$/.test(text))
    return { notice: { tone: "neutral", title: "Opens an app", text: `It starts whichever app handles "${scheme}" on your phone. Scan it only inside the app it is meant for.` }, rows: [content(text)] };
  return { notice: { tone: "neutral", title: "Plain text", text: "It does nothing by itself." }, rows: [content(text)] };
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

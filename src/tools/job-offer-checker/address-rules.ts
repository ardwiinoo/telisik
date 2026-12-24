import { getDomain, getDomainWithoutSuffix } from "tldts";
import { BARE_LINK, EMAIL, findEmails, findLinks, trimLink } from "@/lib/indicators";
import { parseIp } from "@/lib/ip";
import { hasPublicEnding } from "@/lib/public-ending";
import type { Sign } from "@/lib/signs";
import { decodeNames, inspect } from "@/tools/lookalike-characters/lookalikes";
import type { Offer } from "./types";

const list = (text: string) => text.split(" ");
const FREE_EMAIL = /^(?:gmail|googlemail|yahoo|ymail|rocketmail|hotmail|outlook|live|msn|icloud|proton|protonmail|aol|gmx|mail|yandex|zoho|tutanota)\.(?:[a-z]{2,3}|co\.[a-z]{2}|com\.[a-z]{2})$/;
const SHORT_LINKS = list("bit.ly bitly.com s.id tinyurl.com cutt.ly t.co rb.gy is.gd v.gd shorturl.at goo.gl ow.ly tiny.cc short.gy rebrand.ly t.ly");
const SITE_BUILDERS = list("blogspot.com wixsite.com weebly.com wordpress.com sites.google.com netlify.app vercel.app github.io pages.dev workers.dev web.app firebaseapp.com carrd.co my.canva.site webflow.io framer.website glitch.me 000webhostapp.com");
/** Large sites that anyone can post on. Their age says nothing about the offer. */
const PLATFORMS = list(
  "google.com forms.gle goo.gl linkedin.com lnkd.in jobstreet.com jobstreet.co.id jobsdb.com glints.com kalibrr.com kalibrr.id karir.com indeed.com topkarir.com loker.id pintarnya.com kitalulus.com dealls.com urbanhire.com " +
    "kemnaker.go.id instagram.com facebook.com fb.com tiktok.com youtube.com youtu.be x.com twitter.com threads.net wa.me whatsapp.com t.me telegram.me telegram.org linktr.ee microsoft.com office.com zoom.us apple.com",
);
const RECRUITING = /karir|karier|career|recruit|rekrut|loker|lowongan|hiring|(?:^|[^a-z])(?:hrd|jobs?)(?:$|[^a-z])/;
const APP_FILE = /\.(?:apk|xapk|apks|exe|msi|scr)$/i;

const isOn = (host: string, sites: string[]) => sites.some((site) => host === site || host.endsWith(`.${site}`));
export const isShortLink = (host: string) => isOn(host, SHORT_LINKS);

export type Addresses = { emails: string[]; links: { text: string; url: URL }[] };

/** Every email address and link in the offer, whether it is in the text or in its own field. */
export function findAddresses({ text, link, email }: Pick<Offer, "text" | "link" | "email">): Addresses {
  const everything = `${email}\n${link}\n${text}`;
  const withoutEmails = everything.replace(EMAIL, " ");
  const bare = Array.from(withoutEmails.matchAll(BARE_LINK), ([match]) => trimLink(match)).filter((match) => hasPublicEnding(match.split(/[/?#:]/, 1)[0]));
  const links = new Map<string, { text: string; url: URL }>();
  for (const found of [...findLinks(withoutEmails), ...bare]) {
    const full = /^[a-z]+:\/\//i.test(found) ? found : `https://${found}`;
    if (!URL.canParse(full)) continue;
    const url = new URL(full);
    if (!links.has(url.href)) links.set(url.href, { text: found, url });
  }
  return { emails: [...new Set(findEmails(everything))], links: [...links.values()] };
}

const hostOf = (email: string) => email.slice(email.lastIndexOf("@") + 1);

/** Registered domains whose age says something about the offer, the sender's first. */
export function domainsToCheck({ emails, links }: Addresses, max = 3): string[] {
  const hosts = [
    ...emails.map(hostOf).filter((host) => !FREE_EMAIL.test(host)).map((host) => (URL.canParse(`http://${host}`) ? new URL(`http://${host}`).hostname : "")),
    ...links.map(({ url }) => url.hostname),
  ];
  const domains = hosts.filter((host) => host && !isOn(host, [...PLATFORMS, ...SHORT_LINKS, ...SITE_BUILDERS])).flatMap((host) => (hasPublicEnding(host) ? (getDomain(host) ?? []) : []));
  return [...new Set(domains)].slice(0, max);
}

/** Signs in the email addresses and links, without asking anyone. */
export function checkAddresses(addresses: Addresses): Sign[] {
  const { emails, links } = addresses;
  const signs: Sign[] = [];
  const add = (quotes: string[], sign: Omit<Sign, "quotes">) => {
    if (quotes.length > 0) signs.push({ ...sign, quotes: [...new Set(quotes)].slice(0, 3) });
  };
  const linksWhere = (test: (url: URL, text: string) => boolean) => links.filter(({ url, text }) => test(url, text)).map(({ text }) => text);
  const hostText = (text: string) => decodeNames(text.replace(/^[a-z]+:\/\//i, "").split(/[/?#]/, 1)[0]);
  const isImitation = (host: string) => inspect(host).findings.length > 0;

  add(linksWhere(({ pathname }) => APP_FILE.test(pathname)), {
    id: "app-file", strength: "strong", title: "Links to an app outside the app store",
    detail: "Do not install it. Such apps can read your messages, including bank codes. No employer needs one to accept an application.",
  });
  add(linksWhere(({ hostname }) => parseIp(hostname.replace(/^\[|\]$/g, "")) !== null), {
    id: "ip-link", strength: "strong", title: "Links to a number instead of a name",
    detail: "Companies use a domain name. A bare IP address hides who runs the site.",
  });
  add([...linksWhere((_, text) => isImitation(hostText(text))), ...emails.filter((email) => isImitation(decodeNames(hostOf(email))))], {
    id: "lookalike", strength: "strong", title: "Uses letters that imitate another name",
    detail: "Letters from another alphabet make this address look like a different one. Honest companies do not do that.",
  });
  add(linksWhere(({ hostname }) => isOn(hostname, SITE_BUILDERS)), {
    id: "site-builder", strength: "medium", title: "Uses a free website",
    detail: "Anyone can make a page there in minutes under any name. Look for the same job on the company's own website.",
  });
  add(
    domainsToCheck(addresses, 10).filter((domain) => RECRUITING.test(getDomainWithoutSuffix(domain) ?? "")),
    {
      id: "recruiting-domain", strength: "medium", title: "Uses a separate domain for recruiting",
      detail: "Most companies put jobs on their own website. Names such as company-career.com are often made to imitate one, so check that the official website links to it.",
    },
  );
  add(linksWhere(({ hostname }) => isOn(hostname, SHORT_LINKS)), {
    id: "short-link", strength: "weak", title: "Uses a short link",
    detail: "It hides where it leads. Open it with Short Link Expander first.",
  });
  add(emails.filter((email) => FREE_EMAIL.test(hostOf(email))), {
    id: "free-email", strength: "weak", title: "Uses a free email address",
    detail: "Small businesses use them too, but a large company writes from its own domain.",
  });

  const emailDomains = domainsToCheck({ emails, links: [] });
  const linkDomains = domainsToCheck({ emails: [], links });
  if (emailDomains.length > 0 && linkDomains.length > 0 && !emailDomains.some((domain) => linkDomains.includes(domain)))
    add([emailDomains[0], linkDomains[0]], {
      id: "different-domains", strength: "weak", title: "Email and website do not match",
      detail: "They are on different domains. Find out which one belongs to the company.",
    });
  return signs;
}

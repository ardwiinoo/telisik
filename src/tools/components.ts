"use client";

// Has to be a client file: Next.js does not split code that a server component loads with dynamic().

import dynamic from "next/dynamic";
import { createElement, type ComponentType } from "react";

/** Page component of every available tool, by slug. Each one is downloaded only on its own page. */
export const TOOL_COMPONENTS: Record<string, ComponentType> = {
  "dns-lookup": dynamic(() => import("./dns-lookup/dns-lookup").then((m) => m.DnsLookup)),
  "email-header-analyzer": dynamic(() => import("./email-header-analyzer/email-header-analyzer").then((m) => m.EmailHeaderAnalyzer)),
  "password-breach-check": dynamic(() => import("./password-breach-check/password-breach-check").then((m) => m.PasswordBreachCheck)),
  "password-generator": dynamic(() => import("./password-generator/password-generator").then((m) => m.PasswordGenerator)),
  "exif-reader": dynamic(() => import("./exif-reader/exif-reader").then((m) => m.ExifReader)),
  "jwt-decoder": dynamic(() => import("./jwt-decoder/jwt-decoder").then((m) => m.JwtDecoder)),
  "dork-builder": dynamic(() => import("./dork-builder/dork-builder").then((m) => m.DorkBuilder)),
  "lost-phone-guide": dynamic(() => import("./lost-phone-guide/lost-phone-guide").then((m) => m.LostPhoneGuide)),
  "whois": dynamic(() => import("./whois/whois").then((m) => m.Whois)),
  "subdomain-finder": dynamic(() => import("./subdomain-finder/subdomain-finder").then((m) => m.SubdomainFinder)),
  "email-auth-checker": dynamic(() => import("./email-auth-checker/email-auth-checker").then((m) => m.EmailAuthChecker)),
  "ip-info": dynamic(() => import("./ip-info/ip-info").then((m) => m.IpInfo)),
  "ip-reputation": dynamic(() => import("./ip-reputation/ip-reputation").then((m) => m.IpReputation)),
  "url-scanner": dynamic(() => import("./url-scanner/url-scanner").then((m) => m.UrlScanner)),
  "file-hash-checker": dynamic(() => import("./file-hash-checker/file-hash-checker").then((m) => m.FileHashChecker)),
  "short-link-expander": dynamic(() => import("./short-link-expander/short-link-expander").then((m) => m.ShortLinkExpander)),
  "security-headers": dynamic(() => import("./security-headers/security-headers").then((m) => m.SecurityHeaders)),
  "tech-detector": dynamic(() => import("./tech-detector/tech-detector").then((m) => m.TechDetector)),
  "web-archive": dynamic(() => import("./web-archive/web-archive").then((m) => m.WebArchive)),
  "lookalike-characters": dynamic(() => import("./lookalike-characters/lookalike-characters").then((m) => m.LookalikeCharacters)),
  "job-offer-checker": dynamic(() => import("./job-offer-checker/job-offer-checker").then((m) => m.JobOfferChecker)),
  "tracking-link-cleaner": dynamic(() => import("./tracking-link-cleaner/tracking-link-cleaner").then((m) => m.TrackingLinkCleaner)),
  "text-hash": dynamic(() => import("./text-hash/text-hash").then((m) => m.TextHash)),
  "hmac": dynamic(() => import("./hmac/hmac").then((m) => m.Hmac)),
  "base64": dynamic(() => import("./base64/base64").then((m) => m.Base64)),
  "base32": dynamic(() => import("./base32/base32").then((m) => m.Base32)),
  "hex-binary": dynamic(() => import("./hex-binary/hex-binary").then((m) => m.HexBinary)),
  "url-encoder": dynamic(() => import("./url-encoder/url-encoder").then((m) => m.UrlEncoder)),
  "html-entities": dynamic(() => import("./html-entities/html-entities").then((m) => m.HtmlEntities)),
  "rot13": dynamic(() => import("./rot13/rot13").then((m) => m.Rot13)),
  "morse-code": dynamic(() => import("./morse-code/morse-code").then((m) => m.MorseCode)),
  "hash-identifier": dynamic(() => import("./hash-identifier/hash-identifier").then((m) => m.HashIdentifier)),
  "url-defanger": dynamic(() => import("./url-defanger/url-defanger").then((m) => m.UrlDefanger)),
  "log-extractor": dynamic(() => import("./log-extractor/log-extractor").then((m) => m.LogExtractor)),
  "json-formatter": dynamic(() => import("./json-formatter/json-formatter").then((m) => m.JsonFormatter)),
  "xml-formatter": dynamic(() => import("./xml-formatter/xml-formatter").then((m) => m.XmlFormatter)),
  "sql-formatter": dynamic(() => import("./sql-formatter/sql-formatter").then((m) => m.SqlFormatter)),
  "yaml-converter": dynamic(() => import("./yaml-converter/yaml-converter").then((m) => m.YamlConverter)),
  "json-to-csv": dynamic(() => import("./json-to-csv/json-to-csv").then((m) => m.JsonToCsv)),
  "regex-tester": dynamic(() => import("./regex-tester/regex-tester").then((m) => m.RegexTester)),
  "text-diff": dynamic(() => import("./text-diff/text-diff").then((m) => m.TextDiff)),
  "uuid-generator": dynamic(() => import("./uuid-generator/uuid-generator").then((m) => m.UuidGenerator)),
  "timestamp-converter": dynamic(() => import("./timestamp-converter/timestamp-converter").then((m) => m.TimestampConverter)),
  "cron-explainer": dynamic(() => import("./cron-explainer/cron-explainer").then((m) => m.CronExplainer)),
  "user-agent-parser": dynamic(() => import("./user-agent-parser/user-agent-parser").then((m) => m.UserAgentParser)),
  "chmod-calculator": dynamic(() => import("./chmod-calculator/chmod-calculator").then((m) => m.ChmodCalculator)),
  "bcrypt": dynamic(() => import("./bcrypt/bcrypt").then((m) => m.Bcrypt)),
  "aes-encryption": dynamic(() => import("./aes-encryption/aes-encryption").then((m) => m.AesEncryption)),
  "reverse-dns": dynamic(() => import("./reverse-dns/reverse-dns").then((m) => m.ReverseDns)),
  "mx-lookup": dynamic(() => import("./mx-lookup/mx-lookup").then((m) => m.MxLookup)),
  "txt-lookup": dynamic(() => import("./txt-lookup/txt-lookup").then((m) => m.TxtLookup)),
  "ns-lookup": dynamic(() => import("./ns-lookup/ns-lookup").then((m) => m.NsLookup)),
  "caa-lookup": dynamic(() => import("./caa-lookup/caa-lookup").then((m) => m.CaaLookup)),
  "dns-propagation": dynamic(() => import("./dns-propagation/dns-propagation").then((m) => m.DnsPropagation)),
  "dnssec-checker": dynamic(() => import("./dnssec-checker/dnssec-checker").then((m) => m.DnssecChecker)),
  "domain-age": dynamic(() => import("./domain-age/domain-age").then((m) => m.DomainAge)),
  "domain-availability": dynamic(() => import("./domain-availability/domain-availability").then((m) => m.DomainAvailability)),
  "punycode-converter": dynamic(() => import("./punycode-converter/punycode-converter").then((m) => m.PunycodeConverter)),
  "username-checker": dynamic(() => import("./username-checker/username-checker").then((m) => m.UsernameChecker)),
  "dkim-checker": dynamic(() => import("./dkim-checker/dkim-checker").then((m) => m.DkimChecker)),
  "bimi-checker": dynamic(() => import("./bimi-checker/bimi-checker").then((m) => m.BimiChecker)),
  "spf-generator": dynamic(() => import("./spf-generator/spf-generator").then((m) => m.SpfGenerator)),
  "dmarc-generator": dynamic(() => import("./dmarc-generator/dmarc-generator").then((m) => m.DmarcGenerator)),
  "disposable-email-checker": dynamic(() => import("./disposable-email-checker/disposable-email-checker").then((m) => m.DisposableEmailChecker)),
};

/** The page of one tool. Only the code of that tool is downloaded. */
export function ToolView({ slug }: { slug: string }) {
  return createElement(TOOL_COMPONENTS[slug]);
}

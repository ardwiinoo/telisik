import dynamic from "next/dynamic";
import type { ComponentType } from "react";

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
};

# Proposal

## Why

DNS Lookup shows every record of a domain at once, but not what a record means, whether it has spread, or whether it is signed. People who run a domain or judge a sender need those answers one at a time. Username Checker has been on the home page as "not available" since the first release.

## What Changes

- Ten domain tools: Reverse DNS, MX Lookup, TXT Lookup, NS Lookup, CAA Lookup, DNS Propagation, DNSSEC Checker, Domain Age, Domain Availability and Punycode Converter.
- Five email tools: DKIM Checker, BIMI Checker, SPF Generator, DMARC Generator and Disposable Email Checker.
- Username Checker: asks several hundred sites whether an account with a name exists, with results appearing one by one.
- The SPF/DMARC Checker points to the DKIM Checker and understands the test mode of the DMARC standard of May 2026 (RFC 9989).
- The home page shows at most six suggestions, with the rest behind a button, because a domain now matches many tools.

Out of scope: the status page, and the remaining phase 2 categories.

## Capabilities

### New Capabilities

- `dns-records`: the tools that read and explain one kind of DNS record, compare resolvers, and check DNSSEC.
- `domain-registration`: the age and availability of a domain.
- `email-records`: DKIM, BIMI, the SPF and DMARC generators, and disposable addresses.
- `username-checker`: finding accounts by username.

### Modified Capabilities

- `text-tools`: adds the Punycode Converter.
- `email-auth-checker`: DKIM has its own tool; test mode counts as a weaker policy.
- `tool-catalog`: the number of suggestions is limited.

## Impact

- **Code**: sixteen folders under `src/tools/`, twelve API routes, an optional second field on the shared server tool page, streaming in `runTool`, and an option in `safeFetch` to not follow redirects.
- **Data**: a list of sites derived from WhatsMyName (CC BY-SA 4.0) and a list of disposable email domains (CC0), both stored in the repository.
- **Third-party services**: the public DNS services of Google, AdGuard, DNS.SB, AliDNS and DNSPod besides Cloudflare, and the sites Username Checker asks. No keys.
- **Database**: no schema change.

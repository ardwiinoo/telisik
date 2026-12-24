# Proposal

## Why

Eleven of the 20 tools need Telisik's server, because the services behind them do not accept requests from a browser or because the tool has to open a link the user does not want to open. These cover the core promise, "check before you trust": suspicious links, domains, addresses and files.

## What Changes

- Eleven new tools: WHOIS / RDAP, Subdomain Finder, SPF/DMARC Checker, IP Info, IP Reputation, URL Scanner, File Hash Checker, Short Link Expander, Security Headers, Tech Detector and Web Archive.
- `safe-fetch`: the only way the server opens an address that came from a user. It refuses private networks, also through DNS and redirects.
- A `cache` table, so repeated lookups do not use up third-party quotas.
- Tools whose API key is missing say "Not configured" instead of failing or showing made-up data.
- WHOIS asks the registry listed by IANA directly instead of rdap.org. rdap.org blocks some networks and recommends this for regular use.

Out of scope: status badges, `/status` and Username Checker (the next change).

## Capabilities

### New Capabilities

- `safe-fetch`: opening user-supplied addresses without exposing the internal network.
- `result-cache`: reusing recent results of third-party lookups.
- `whois`: registration details of a domain.
- `subdomain-finder`: subdomains seen in public certificates.
- `email-auth-checker`: a domain's protection against email spoofing.
- `ip-info`: open ports and known weaknesses of an IP address.
- `ip-reputation`: abuse reports about an IP address.
- `url-scanner`: opening a link in a remote browser.
- `file-hash-checker`: checking a file against known malware without uploading it.
- `short-link-expander`: where a short link leads.
- `security-headers`: browser protections a website turns on.
- `tech-detector`: software a website is built with.
- `web-archive`: older copies of a web page.

### Modified Capabilities

- `rate-limiting`: limits for the new tools, and long waits shown in minutes.
- `tool-catalog`: URL Scanner waits for confirmation instead of running at once.
- `platform-operations`: optional configuration, and "Not configured".

## Impact

- **Code**: eleven folders under `src/tools/`, their API routes, `src/server/safe-fetch.ts`, `src/server/cache.ts`, and a shared form and result component that DNS Lookup also uses.
- **Database**: new `cache` table with its migration.
- **Dependencies**: `tldts`, to find the registered part of a domain name.
- **Configuration**: optional `ABUSEIPDB_API_KEY`, `URLSCAN_API_KEY` and `VIRUSTOTAL_API_KEY`.
- **Third-party terms**: VirusTotal's public API and Shodan InternetDB are for non-commercial use only. Telisik must stay non-commercial while it uses them.

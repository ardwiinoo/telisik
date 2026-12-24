# Proposal

## Why

Telisik can rate the security headers of a website and name its software, but it cannot answer the first questions an owner asks: is the site up, is it fast, is the certificate about to expire, what do search engines and chat apps see. On the network side there is no way to see your own address, who runs a network, or to work out a subnet.

## What Changes

- Twelve website tools: Up or Down, Response Time, HTTP Headers, Redirect Checker, SSL Checker, Robots.txt Checker, Sitemap Checker, Link Preview, Cookie Checker, HSTS Checker, Compression Checker and Security.txt Checker.
- Seven network tools: My IP, ASN Lookup, Email Blocklist Checker, Subnet Calculator, CIDR Converter, IPv4 to IPv6 and MAC Vendor.
- One shared page for server tools that answer with a conclusion, facts, lists and remarks.
- The home page puts tools for a narrow question after the general ones.

Out of scope: watching a site over time, running a whole page with its scripts, scanning ports, and the remaining phase 2 categories.

## Capabilities

### New Capabilities

- `website-delivery`: how a website answers: up or down, speed, headers, redirects, cookies, HSTS and compression.
- `website-files`: what a website publishes for machines: robots.txt, sitemap, link preview and security.txt.
- `ssl-checker`: the certificate of a website.
- `network-lookup`: the visitor's own address, networks, email blocklists and makers of network hardware.
- `address-calculators`: subnets, ranges and IPv6 forms, worked out in the browser.

### Modified Capabilities

- `safe-fetch`: the same rules apply to reading a certificate.
- `tool-catalog`: order of suggestions for narrow tools.

## Impact

- **Code**: nineteen folders under `src/tools/`, sixteen API routes, a shared report page, timings and raw bodies in `safeFetch`, and a safe TLS connection.
- **Data**: the public registry of hardware makers from IEEE, stored in the repository with a script to update it.
- **Third-party services**: Team Cymru (through Cloudflare DoH), RIPEstat, hstspreload.org, and ten email blocklists (through Cloudflare DoH). No keys.
- **Database**: no schema change.

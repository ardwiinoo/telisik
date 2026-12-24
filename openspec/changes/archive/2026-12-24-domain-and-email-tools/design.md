# Design

## Context

DNS Lookup, WHOIS and the SPF/DMARC Checker already ask Cloudflare and the registries, limit requests per visitor and never log input. `safeFetch` is the only way to open addresses that come from users. This change builds on all three.

## Goals / Non-Goals

**Goals:** say what a record means instead of only showing it; never turn "could not check" into "no"; keep the load on other people's servers small.

**Non-Goals:** asking name servers directly over UDP, checking whether a mailbox exists, collecting profile data, getting around robot checks.

## Decisions

### One library for DNS, one page per question
`queryDns` learns PTR, DS and DNSKEY, the "validated" flag, and other resolvers. MX, TXT, NS and CAA share a page component, because only the explanation differs.

### Resolvers for DNS Propagation
Cloudflare, Google, AdGuard (unfiltered), DNS.SB, AliDNS and DNSPod answer JSON over HTTPS without a key. All were tested on 2026-12-24. Quad9 and Mullvad did not answer in JSON, NextDNS is meant for accounts. AliDNS and DNSPod show the view from China. They do not tell where an answer was given, so the page names services, not countries.

### DNSSEC through a validating resolver
Validating signatures ourselves needs a full implementation of the protocol. Cloudflare validates: SERVFAIL that disappears with checking disabled means a broken signature. The checked name is the registered domain, because that is where DS records are.

### Availability asks DNS first
A name that exists in DNS is taken, which saves a question to the registry. Only names missing from DNS go to the registry, and only its "not found" counts as free. Endings: com, net, org, id, co.id, my.id, web.id, xyz, app and dev, all with a public registry lookup.

### Disposable domains are checked in the browser
The list (about 12,700 domains, CC0) is part of the page, so the address is never sent. The page shows the date of the list. The cost is a larger download on this page only.

### Username sites: a tested subset of WhatsMyName
WhatsMyName describes for each site what an existing and a missing account look like, which allows the answer "unknown". Sherlock often has only one of the two. The project closed in November 2026, so the list is ours to maintain. `scripts/check-username-sites.ts` tests every site with an existing account and two random names, and only sites that pass all three are kept. The list is under CC BY-SA 4.0: it stays a separate file with its source, and the page credits it.

Left out besides adult and dating sites: sites about health, politics, sexual orientation or gender, archives, mirrors, and sites that need more than a simple page request.

### Answers are streamed as lines of JSON
A `fetch` response that is read line by line needs no extra library and stops when the visitor leaves. `runTool` passes a stream through after the same checks. Caddy does not buffer (`flush_interval -1`).

### Load
20 sites at a time, 8 seconds and 1 MB per site, two checks at once on the server, ten checks per visitor in ten minutes. Recent results and refusals because the server is busy do not count, since they ask no site; all requests together are limited to 60 in ten minutes. Statuses are cached for an hour under a hash of the name, without the name.

### No disguise
Requests identify themselves as an automated checker. Sites that refuse are shown as "could not be checked".

## Risks / Trade-offs

- [Sites block servers in data centres more than homes] → counted as "could not be checked"; the list can be tested again on the server.
- [The list gets old] → the test script removes sites that changed.
- [The tool can be used to look for other people] → only status and link, strict limit, warning about equal names, sensitive sites left out.
- [Registry of .id is slow] → "unknown" with a way to try again.

## Migration Plan

No data or configuration changes. Rolling back removes the pages.

## Open Questions

None.

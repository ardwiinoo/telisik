# Design

## Context

`safeFetch` is the only way to open addresses that come from visitors. `ServerTool` is the page for one input and one answer, and `recordTool` showed in the last change that a page can be left out when tools share the form of their answer.

## Goals / Non-Goals

**Goals:** a plain conclusion first, details after; tell "no" from "could not check"; few requests per check.

**Non-Goals:** monitoring, running scripts of a page, port scans, speed tests from several countries.

## Decisions

### One report for most tools
A server tool returns `{ subject, notice, rows, lists, remarks, links }` and `reportTool` shows it. The logic stays a function that can be tested without a page. Link Preview adds its card, and My IP has no input, so they build on the parts.

### Timings and raw bodies come from safeFetch
It already owns the connection. It reports how long DNS, connecting, TLS, waiting and downloading took, can hand out the body as it was sent, and tells a caller about the headers of every step. No second HTTP client that could forget a check.

### Certificates are read without trusting them
The connection accepts any certificate, because an expired one is exactly what has to be shown. Nothing is sent or read besides the handshake. Whether the certificate is trusted comes from the roots of Node. Addresses go through the same check as in `safeFetch`.

### Up or Down asks twice
One lost packet should not be reported as an outage, so a failed request is repeated once. Only one place is asked, and the page says so.

### Response time is the median of three
One request says little. More would load the site. The first visit is measured, without connections kept open.

### Link previews are fetched by the server
Loading the image in the browser would show the visitor's address to the site. The server fetches it, up to 2 MB, only PNG, JPEG, GIF and WebP, and sends it along.

### Crawlers in Robots.txt Checker
The path of the entered address is tested for a fixed list of search engines and AI crawlers with the rules of RFC 9309. The matcher is written by hand, because a regular expression made from the file could be made very slow on purpose.

### ASN data from Team Cymru, prefixes from RIPEstat
Team Cymru answers over DNS, so the existing client is enough and the answer comes within a second. RIPEstat is slower and is asked only for the prefixes of an AS number. If it fails, the rest is still shown.

### Blocklists that answer public resolvers
Tested on 2026-12-24: SpamCop, PSBL, UCEPROTECT level 1, DroneBL, Truncate, Mailspike, blocklist.de, Spam Eating Monkey, s5h and 0spam list their test address `127.0.0.2` when asked through Cloudflare. Spamhaus refuses public resolvers and Barracuda asks for registration, so the page links to both. Each check also asks for the test address: a list that does not know it is shown as "could not be checked", never as "not listed".

### MAC addresses are cut before they are sent
The registry has about 55,000 entries, over a megabyte, too much for a page. The browser sends the first nine digits at most, which name the maker but not the device.

### My IP does not look anything up
Showing the address needs no third party. Links lead to ASN Lookup and IP Info for more.

## Risks / Trade-offs

- [Sites answer automated visits differently] → a refusal is shown as such, and the pages say that a browser can get another answer.
- [Response time depends on where Telisik runs] → stated on the page, and the parts are shown separately.
- [Blocklists disappear] → the test address reveals it.
- [Certificates that Node trusts can be refused by an old device] → the chain is listed.

## Migration Plan

No data or configuration changes. Rolling back removes the pages.

## Open Questions

None.

# Tasks

## 1. Groundwork

- [x] 1.1 Extend `safeFetch` with timings, raw bodies and the headers of every step, and add a safe TLS connection; verify that private addresses are refused by both
- [x] 1.2 Build the shared report page; verify by keyboard and at 360 px
- [x] 1.3 Put narrow tools after general ones in the suggestions; verify the order for a URL

## 2. Website tools (one commit each)

- [x] 2.1 Up or Down; verify tests for up, refused, error, down and unknown
- [x] 2.2 Response Time; verify tests for the median and the rating
- [x] 2.3 HTTP Headers; verify tests for known, unknown and repeated headers
- [x] 2.4 Redirect Checker; verify tests for loops, temporary steps and the four forms of a home page
- [x] 2.5 SSL Checker; verify against valid, expired, self-signed, wrong-name and incomplete certificates
- [x] 2.6 Robots.txt Checker; verify tests for groups, longest match and wildcards
- [x] 2.7 Sitemap Checker; verify tests for lists, indexes, gzip and mistakes
- [x] 2.8 Link Preview; verify tests for fallbacks, and that the browser never contacts the site
- [x] 2.9 Cookie Checker; verify tests for lifetimes, refused cookies and hidden values
- [x] 2.10 HSTS Checker; verify tests for preload conditions
- [x] 2.11 Compression Checker; verify tests for sizes and missing Vary
- [x] 2.12 Security.txt Checker; verify tests for required fields and expiry

## 3. Network tools (one commit each)

- [x] 3.1 My IP; verify that no third party is asked
- [x] 3.2 ASN Lookup; verify tests for IPv4, IPv6, AS numbers and unannounced addresses
- [x] 3.3 Email Blocklist Checker; verify tests for listed, clean and dead lists
- [x] 3.4 Subnet Calculator; verify tests for IPv4, IPv6, /31 and /32
- [x] 3.5 CIDR Converter; verify tests in both directions
- [x] 3.6 IPv4 to IPv6; verify tests in both directions
- [x] 3.7 MAC Vendor; verify tests for the three block sizes and random addresses, and that nine digits at most are sent

## 4. Integration

- [ ] 4.1 Run lint, typecheck, tests and build; verify all pass
- [ ] 4.2 Check every new page at 360 px and on desktop, by keyboard, with an accessibility scan
- [ ] 4.3 Try every new tool against the real services
- [ ] 4.4 Update README

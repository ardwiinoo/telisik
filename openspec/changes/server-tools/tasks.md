# Tasks

## 1. Groundwork

- [x] 1.1 Build `safe-fetch`; verify tests for private IPv4 and IPv6 forms, DNS answers, redirects to private addresses, ports, schemes, redirect limit, deadline, size and compressed bodies
- [x] 1.2 Add the `cache` table and helper with cleanup; verify tests against Postgres for reuse, expiry, failures not cached and no plain input in the key
- [x] 1.3 Add optional API keys and the "Not configured" state; verify tests, and that the startup log names variables without values
- [x] 1.4 Build the shared tool form and results component and move DNS Lookup to it; verify the existing browser checks still pass

## 2. Tools (one commit each)

- [x] 2.1 WHOIS / RDAP; verify tests for registry choice, subdomains, unknown domains and endings without RDAP, then real `.com` and `.id` domains
- [x] 2.2 Subdomain Finder; verify tests for wildcards, duplicates, foreign names and failures, then the real service or its failure message
- [x] 2.3 SPF/DMARC Checker; verify tests for missing, duplicate and weak records, the 10 lookup limit and inherited policy, then a real domain
- [x] 2.4 IP Info; verify tests for private addresses and unknown addresses, then `1.1.1.1`
- [x] 2.5 IP Reputation; verify tests against documented responses and the "Not configured" state
- [x] 2.6 URL Scanner; verify tests that scans are never public, for progress and refusals, and the "Not configured" state
- [ ] 2.7 File Hash Checker; verify tests against documented responses, and in a browser that only the hash is sent
- [ ] 2.8 Short Link Expander; verify tests for chains that end, break or are blocked, then a real short link
- [ ] 2.9 Security Headers; verify tests for each check, then a real website
- [ ] 2.10 Tech Detector; verify tests for the signatures, then real websites
- [ ] 2.11 Web Archive; verify tests for pages with, without and with partial results, then a real page

## 3. Integration

- [ ] 3.1 Run lint, typecheck, tests and build; verify all pass
- [ ] 3.2 Check every tool at 360 px and on desktop, by keyboard, with an accessibility scan; verify no sideways scrolling, console errors or violations
- [ ] 3.3 Try localhost, private addresses and redirects to them against the running app; verify all are refused and no input is in the logs
- [ ] 3.4 Build the production image and run it with the server's restrictions; verify it is healthy, the migration ran and no key is in the image

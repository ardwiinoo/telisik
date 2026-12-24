# Tasks

## 1. Groundwork

- [x] 1.1 Add search and a category filter to the home page, with Indonesian names; verify tests for matching, then the page by keyboard and at 360 px
- [ ] 1.2 Build the shared text tool page; verify it in a browser with the first tool, including errors and the size limit
- [x] 1.3 Add shared detection of links, addresses and emails in text; verify tests, including on a long hostile text

## 2. Job Offer Checker

- [x] 2.1 Text rules for payment, salary and chat apps; verify tests with honest and fake offers in Indonesian and English, including denied payments
- [x] 2.2 Email, link and domain age checks; verify tests for each sign and for failed lookups
- [ ] 2.3 Page with risk, reasons, manual checks and export; verify in a browser that only domain names are sent

## 3. Text tools (one commit each)

- [x] 3.1 Tracking Link Cleaner; verify tests that only trackers are removed and the rest stays the same
- [x] 3.2 Lookalike Characters; verify tests for mixed scripts, invisible characters, `xn--` names and real Cyrillic text
- [x] 3.3 Text Hash; verify tests against Node's hashes
- [x] 3.4 HMAC; verify tests against RFC 4231
- [x] 3.5 Base64; verify tests for UTF-8, URL-safe input, binary data and broken input
- [ ] 3.6 Base32; verify tests against RFC 4648
- [ ] 3.7 Hex & Binary; verify tests for both directions and broken input
- [ ] 3.8 URL Encoder; verify tests for both directions and broken input
- [ ] 3.9 HTML Entities; verify tests for named, numeric and unknown entities
- [ ] 3.10 ROT13; verify tests
- [ ] 3.11 Morse Code; verify tests for both directions and unknown characters
- [ ] 3.12 Hash Identifier; verify tests for each format
- [ ] 3.13 URL Defanger; verify tests for both directions
- [ ] 3.14 Log Extractor; verify tests for duplicates, defanged input and false matches

## 4. Integration

- [ ] 4.1 Run lint, typecheck, tests and build; verify all pass
- [ ] 4.2 Check every new page at 360 px and on desktop, by keyboard, with an accessibility scan; verify no sideways scrolling, console errors or violations
- [ ] 4.3 Check network traffic of every new tool; verify that nothing typed leaves the browser, apart from the domain names of Job Offer Checker

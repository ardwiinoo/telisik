# Tasks

## 1. Groundwork

- [x] 1.1 Extend the DNS library with PTR, DS, DNSKEY, the validated flag and other resolvers; verify tests and that DNS Lookup is unchanged
- [x] 1.2 Give the server tool page an optional second field; verify that links keep both values
- [x] 1.3 Limit home page suggestions to six; verify by keyboard and at 360 px

## 2. Domain tools (one commit each)

- [x] 2.1 Reverse DNS; verify tests for IPv4, IPv6, confirmed and unconfirmed names
- [x] 2.2 MX Lookup; verify tests for order, providers and domains without mail
- [x] 2.3 TXT Lookup; verify tests for known and unknown purposes
- [x] 2.4 NS Lookup; verify tests for name servers without address
- [x] 2.5 CAA Lookup; verify tests for inheritance and `;`
- [x] 2.6 DNS Propagation; verify tests for order, differences and failing services
- [x] 2.7 DNSSEC Checker; verify against a valid, an unsigned and a broken domain
- [x] 2.8 Domain Age; verify tests for new, old and unknown dates
- [x] 2.9 Domain Availability; verify tests for taken, free and unknown
- [x] 2.10 Punycode Converter; verify tests in both directions

## 3. Email tools (one commit each)

- [ ] 3.1 DKIM Checker; verify tests for key lengths, revoked keys and no selector
- [ ] 3.2 BIMI Checker; verify tests for policy, logo and certificate
- [ ] 3.3 SPF Generator; verify tests for order, invalid input and the lookup limit
- [ ] 3.4 DMARC Generator, and test mode in the SPF/DMARC Checker; verify tests
- [ ] 3.5 Disposable Email Checker; verify tests for subdomains and that nothing is sent

## 4. Username Checker

- [x] 4.1 Build and test the list of sites; verify that every site passes with an existing and two unused names
- [x] 4.2 Stream results with progress, cancel, limits and warning; verify tests and in a browser

## 5. Integration

- [ ] 5.1 Run lint, typecheck, tests and build; verify all pass
- [ ] 5.2 Check every new page at 360 px and on desktop, by keyboard, with an accessibility scan
- [ ] 5.3 Try every new tool against the real services
- [ ] 5.4 Update README and the credits for the two lists

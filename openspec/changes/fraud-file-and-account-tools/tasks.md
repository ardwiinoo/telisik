# Tasks

## 1. Shared groundwork

- [ ] 1.1 Add the libraries, the script that copies the text recognition files, and the new policies; verify the headers on a production build
- [x] 1.2 Build the shared file field and ZIP reader; verify tests for stored, compressed, oversized and damaged archives

## 2. Anti-fraud (one commit each)

- [x] 2.1 Lookalike Domains; verify tests for variants, imitations, official domains, same owner and failed lookups, then a real lookup
- [x] 2.2 QR Code Reader; verify tests for links, Wi-Fi, contacts, QRIS and its checksum, then an image in a browser
- [x] 2.3 Scam Chat Checker; verify tests for each pattern with honest counterparts
- [ ] 2.4 Phishing Quiz; verify tests that addresses are reserved and every message has an explanation, then a full round in a browser
- [ ] 2.5 Online Shop Checklist; verify the advice and the official links

## 3. Files and images (one commit each)

- [ ] 3.1 PDF Metadata; verify tests for properties, dates, revisions and passwords, then a real file
- [ ] 3.2 Office Metadata; verify tests for all formats, comments, tracked changes, hidden parts and macros
- [ ] 3.3 File Checksum; verify tests against Node's hashes and a large file in a browser
- [ ] 3.4 File Type Checker; verify tests for signatures and misleading names
- [ ] 3.5 Image Redactor; verify in a browser that covered pixels are gone and that the keyboard works
- [ ] 3.6 Image Compare; verify tests for equal, scaled and different pixels
- [ ] 3.7 Error Level Analysis; verify that an edited area stands out in a made-up image
- [ ] 3.8 Video Frames; verify size and moment of a saved frame in a browser
- [ ] 3.9 Text from Image; verify Indonesian and English text in a browser with requests only to the site

## 4. Accounts (one commit each)

- [ ] 4.1 Passphrase Generator; verify tests for list sizes and even draws
- [ ] 4.2 Password Strength; verify tests for common, Indonesian and strong passwords
- [ ] 4.3 TOTP Codes; verify the test values of RFC 6238

## 5. Integration

- [ ] 5.1 Run lint, typecheck, tests, build and strict validation; verify all pass
- [ ] 5.2 Check every tool at 360 px and on desktop, by keyboard and with an accessibility scan; verify no sideways scrolling, console errors or violations
- [ ] 5.3 Check that browser tools send no input; verify earlier waves still pass
- [ ] 5.4 Update the README and record decisions

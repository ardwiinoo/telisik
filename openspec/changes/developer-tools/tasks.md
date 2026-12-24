# Tasks

## 1. Groundwork

- [ ] 1.1 Add favourites to the home page and tool pages; verify by keyboard, after a reload, and with storage blocked
- [ ] 1.2 Extend the shared text tool page with a button, a second text, rows and differences; verify that wave 1 tools still pass

## 2. Developer tools (one commit each)

- [x] 2.1 JSON Formatter; verify tests for long numbers, repeated keys and the position of errors
- [x] 2.2 XML Formatter; verify tests for mixed content, CDATA, comments and broken tags
- [x] 2.3 SQL Formatter; verify tests for each dialect and broken input
- [x] 2.4 YAML Converter; verify tests in both directions, several documents and alias bombs
- [x] 2.5 JSON to CSV; verify tests for quoting, nesting, missing fields and long numbers
- [x] 2.6 Regex Tester; verify tests for groups and flags, and in a browser that a runaway pattern is stopped
- [x] 2.7 Text Diff; verify tests, including two large different texts
- [x] 2.8 UUID Generator; verify tests for versions 4 and 7 and for reading the time
- [x] 2.9 Timestamp Converter; verify tests for units, time zones and impossible dates
- [x] 2.10 Cron Explainer; verify tests for descriptions and next runs, including impossible schedules
- [x] 2.11 User-Agent Parser; verify tests with real user agents
- [x] 2.12 Chmod Calculator; verify tests in every notation

## 3. Passwords and secrets

- [x] 3.1 Bcrypt; verify tests for hashing, checking and passwords over 72 bytes
- [ ] 3.2 AES Encryption; verify tests for a round trip, a wrong password and changed data

## 4. Integration

- [ ] 4.1 Run lint, typecheck, tests and build; verify all pass
- [ ] 4.2 Check every new page at 360 px and on desktop, by keyboard, with an accessibility scan
- [ ] 4.3 Verify that nothing typed leaves the browser or enters the address or storage

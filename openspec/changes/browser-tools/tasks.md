# Tasks

## 1. Shared groundwork

- [x] 1.1 Load tool components on demand and state on each tool page where input is processed; verify the registry test passes and the DNS Lookup page names its service
- [ ] 1.2 Allow the Pwned Passwords API in `connect-src`; verify the header on a production build and that another host is blocked
- [x] 1.3 Build shared pieces for results used by several tools; verify lint and typecheck pass

## 2. Tools (one commit each)

- [x] 2.1 Email Header Analyzer; verify tests for folding, encoded words, topmost authentication result, domain comparison, route order and delay, then the page in a browser
- [ ] 2.2 Password Breach Check; verify tests for the range request, padding and failures, then a real check of `password` whose only outside request is the 5 character range
- [ ] 2.3 Password Generator; verify tests for sets, lookalikes, length and even distribution, then the page in a browser
- [ ] 2.4 EXIF Reader & Remover; verify tests that JPEG, PNG and WebP copies keep image data and orientation and hold no other metadata, that damaged files are refused, then identical pixels in a browser
- [ ] 2.5 JWT Decoder; verify tests for UTF-8, large numbers, broken and encrypted tokens, validity times and `none`, then the page in a browser
- [ ] 2.6 Dork Builder; verify tests for every field on both engines, then the page in a browser
- [ ] 2.7 Lost Phone Guide with contacts confirmed on official sites; verify the steps, copying what remains, and that a reload clears progress

## 3. Integration

- [ ] 3.1 Run lint, typecheck, tests and build; verify all pass
- [ ] 3.2 Check every tool at 360 px and on desktop, by keyboard, with an accessibility scan; verify no sideways scrolling, console errors or violations
- [ ] 3.3 Check network traffic while using each browser tool, and a form submitted without scripts; verify no input leaves the browser

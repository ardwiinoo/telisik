# Design

## Context

Text tools, report tools and one file tool exist. Sixteen of the new tools run in the browser, and most of them start with a file. All logic lives in plain modules that Node can test. Only drawing, video and text recognition need a real browser.

## Goals / Non-Goals

**Goals:**

- No file, message, password or key leaves the browser.
- Every tool says what its result does not prove.

**Non-Goals:**

- Deciding whether a photo is fake. Error level analysis gives a hint for a trained eye.
- Changing documents. A cleaned PDF that still holds an old revision would be worse than none.

## Decisions

### Lookalike Domains asks DNS, not registries

About 150 variants are made from the name: missing, doubled, swapped, neighbouring and lookalike characters, hyphens, other endings, and words that scams add, such as `login`. Asking 150 registries is slow and rude, so a name counts as registered when it has name servers. A registered name without name servers is missed, and the page says so. Names on the same name servers as the original are marked, because companies register their own typos. Results are cached for a day.

A short list of well-known Indonesian and global names with their official domains also tells the visitor when the name entered imitates one of them. Every domain in it is checked by hand and by DNS.

### Scam Chat Checker uses fixed rules

It works like the Job Offer Checker: sentences, patterns, strong, medium and weak signs. The sentence splitter is reused. A denial such as "never share your OTP" does not count.

### Examples use invented companies

The quiz uses invented names and the reserved ending `.example`, so no real company is accused and no address leads anywhere.

### QR codes: `qr`

It has no dependencies, is maintained, and reads pixels from a canvas. `jsQR` was rejected because its last release is from 2021. `BarcodeDetector` is missing in most desktop browsers. QRIS is read by our own parser of the EMV format, including its checksum.

### PDF: `pdfjs-dist`

Document information can sit in compressed and encrypted objects, so searching the raw bytes would miss it. The number of saved revisions is counted in the raw bytes.

### Office and ZIP files: own reader

These files are ZIP archives with small XML parts. The browser can inflate, so only the directory has to be read. Each part is limited to 20 MB after unpacking, so a small file cannot fill the memory. Old binary files such as `.doc` are refused with an explanation.

### Checksums in a worker

Browsers have no MD5, and computing it freezes the page for large files. All hashes are computed in a worker, up to 256 MB, because the browser hashes only what fits in memory.

### File types: own table

A signature table with a check of ZIP contents tells an Android app from a Word file. The result is compared with the ending of the name, because "invitation.pdf.apk" is a common trick.

### Image Redactor only paints solid boxes

Blurred and pixelated text can be recovered, so neither is offered. The picture is drawn again, which also drops metadata. Boxes can be added, moved and sized with the keyboard.

### Text recognition: `tesseract.js`, served by us

By default it loads code and data from a CDN, which would tell a third party who uses it. A script copies the files from the packages to `public/ocr/` before `dev` and `build`. WebAssembly needs `'wasm-unsafe-eval'`. A worker follows the policy sent with its own file, so only `/ocr/` gets it, and pages stay strict.

### Password strength: `@zxcvbn-ts`

Counting character kinds rates `Password1!` as strong. zxcvbn looks for words, names, dates and keyboard patterns, and has an Indonesian dictionary.

### Passphrases

Words are drawn with rejection sampling from the EFF large list (7,776 words, 12.9 bits each) or an Indonesian list of common words (4,095 words, 12 bits each). The shown strength comes from the size of the list, not from the words.

## Risks / Trade-offs

- [Text recognition downloads about 8 MB] → Only after an image is chosen, and the page says so. The browser keeps it.
- [Name server lookups miss parked names] → Stated on the page.
- [Scam rules flag honest messages] → The result says what was matched and never says "certainly a scam" or "certainly safe".
- [Official addresses change] → The date of the check is shown, as in the Lost Phone Guide.

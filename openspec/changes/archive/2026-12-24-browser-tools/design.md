# Design

## Context

The registry, page shell, copy button and JSON export exist from the foundation. All seven tools are client components with their logic in plain modules that can be tested without a browser.

## Goals / Non-Goals

**Goals:**

- A visitor who opens one tool downloads only that tool's code.
- Logic that handles bytes, tokens and headers is tested in Node, separately from the interface.

**Non-Goals:**

- Verifying JWT signatures or DKIM signatures. Both need keys or DNS and would suggest more certainty than the tool can give.
- Rewriting HEIC files. The metadata is tied to file offsets, so removing it safely needs a full rewriter.

## Decisions

### Tools are loaded on demand

`src/tools/components.ts` uses `next/dynamic`, so each tool becomes its own chunk. `exifreader` is imported only after a photo is chosen.

### CSP opens one host for every page

`connect-src` gains `https://api.pwnedpasswords.com`. Limiting it to the breach page would not work, because moving between pages inside the app keeps the policy of the first page loaded. Proxying through Telisik's server was rejected: the PRD keeps this check in the browser, and the server should never handle parts of password hashes.

`script-src` keeps `'unsafe-inline'`. This was up for review now that passwords and tokens are handled. An injected script could still only reach this site and Pwned Passwords, no tool renders input as HTML, and there are no accounts or cookies to steal. A nonce would make every page render per request.

### Inputs have no `name`

Fields without a `name` are left out when a browser submits a form itself, so input cannot reach the address or server if a form is submitted before the script loads.

### Pwned Passwords range request

SHA-1 through Web Crypto, `GET /range/<first 5>` with `Add-Padding: true`. Padded entries have a count of 0 and are treated as not found. The service allows any origin, needs no key and has no rate limit.

### Metadata removal works on the file structure

Drawing the photo on a canvas and saving it again would lose quality and colour profiles. Instead the file is walked and only what is needed is copied:

| Format | Kept | Dropped |
|---|---|---|
| JPEG | image segments, JFIF, ICC profile, Adobe colour marker | every other APP segment, comments, anything after the end marker |
| PNG | all chunks except the ones listed | `eXIf`, `tEXt`, `zTXt`, `iTXt`, `tIME`, unknown private chunks, anything after `IEND` |
| WebP | all chunks except the ones listed | `EXIF`, `XMP `, unknown chunks, anything after the container |

If the orientation is not the default, a new EXIF block holding only that tag is added, otherwise the photo would appear rotated. A file whose structure cannot be followed to its end is refused, because a partial clean copy could still hold metadata.

### Password generation

Characters are picked with rejection sampling from `crypto.getRandomValues`. The whole password is redrawn until it has every chosen set, which keeps all valid passwords equally likely.

### Email authentication

Only the topmost `Authentication-Results` is used, since the receiving server adds its header on top and the sender can write anything below. Two domains count as related when they are equal or one is a subdomain of the other. A public suffix list was rejected as too heavy for a hint, so sibling subdomains are reported as different.

### JSON is formatted from its text

`JSON.parse` followed by `JSON.stringify` changes numbers above 2^53. The JWT decoder validates with `JSON.parse` but formats the original text.

## Risks / Trade-offs

- [Contacts in the Lost Phone Guide go out of date] → They live in one data file with the date checked shown on the page.
- [A search engine changes its operators] → Operators are in one table per engine.
- [Legitimate mail services use other domains for Return-Path] → The wording explains this and calls it a sign, not proof.

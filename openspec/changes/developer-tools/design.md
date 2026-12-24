# Design

## Context

Wave 1 added `textTool`, which converts while the user types. Most tools here fit it. Some are slow on purpose (bcrypt, AES key derivation), and some can hang on hostile input (regular expressions).

## Goals / Non-Goals

**Goals:** nothing typed leaves the browser; no loss of data when formatting, such as long numbers; no input can freeze the page for long.

**Non-Goals:** editors with syntax colouring, validation against a schema, saving input.

## Decisions

### Own code for JSON, XML, CSV, diff, cron and user agents
Each is short, and libraries would add size or lose detail. JSON is reformatted from its text, because parsing it into JavaScript numbers changes long IDs. XML is also checked by the browser's own parser, which never loads anything external.

### Libraries for YAML, SQL and bcrypt
Their rules are too large or too risky to write ourselves. All three are maintained, have permissive licences and work without network access. SQL and YAML take less input than other tools, because their parsers are slower.

### Regular expressions run in a worker with a time limit
A pattern can take longer than the age of the universe on a short text. A worker can be stopped from outside, a loop on the page cannot. The limit is 2 seconds.

### Text encryption: AES-256-GCM with a key from a password
PBKDF2 with SHA-256 and 600,000 rounds (the OWASP recommendation) and a new random salt and nonce every time. The result is `telisik1.` followed by Base64 of salt (16 bytes), nonce (12) and ciphertext. The prefix lets us change the settings later. The page describes the format, so nobody depends on Telisik to read their text. The unauthenticated modes that older tools offer are left out, because they hide tampering.

### Favourites stay in the browser
There are no accounts. The list of tool names is kept in `localStorage`, and input is never stored. Favourites repeat above the categories, so a tool never disappears from its usual place.

### Tool code is split in a client file
Next.js does not split code that a server component loads with `dynamic()`, so every tool page downloaded every tool: 543 KB on each page, measured on 2026-12-24. `ToolView` moves the loading into a client component. ROT13 then takes 298 KB, and the libraries load only on their own pages.

### Cron follows the original Unix rules
When both day fields are limited, either one is enough. The page says so when it applies, because it surprises people.

## Risks / Trade-offs

- [User agents no longer tell the truth: Windows 11 says 10] → the page says what cannot be known.
- [A forgotten password makes text unreadable] → stated on the page.
- [Bcrypt in JavaScript is slower than on a server] → the cost is limited to 14.

## Migration Plan

No data or configuration changes. Rolling back removes the pages; saved favourites are then ignored.

## Open Questions

None.

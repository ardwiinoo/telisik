# Proposal

## Why

Fake job offers are among the most common scams in Indonesia, and nothing in Telisik covers them yet. Phase 2 also adds many small text tools. Building each with its own page would repeat the same code dozens of times, and a flat list on the home page does not scale to 100 tools.

## What Changes

- Job Offer Checker: rates the risk of a job offer from its text, links, contact details and the age of its website, with reasons.
- A shared text tool page, so a tool that turns text into text needs only a function, its tests and a short description.
- Twelve tools on that page: Text Hash, HMAC, Base64, Base32, Hex & Binary, URL Encoder, HTML Entities, ROT13, Morse Code, Hash Identifier, URL Defanger and Tracking Link Cleaner.
- Two tools with their own results: Lookalike Characters and Log Extractor, on the same shared page.
- The home page gets a search field and a category filter. Tools can also be found by their Indonesian names.
- A new category, "Encoding".

Out of scope: favourites, Bcrypt, AES and the other phase 2 tools (later waves), reading job portals, and the status page and Username Checker that remain from phase 1.

## Capabilities

### New Capabilities

- `job-offer-checker`: risk signs in a job offer.
- `text-tools`: the shared behaviour of tools that turn text into text, and what each of them does.
- `text-inspection`: finding lookalike characters, trackers and indicators in text.

### Modified Capabilities

- `tool-catalog`: the catalog lists every tool rather than exactly 20, and can be searched and filtered.

## Impact

- **Code**: fifteen folders under `src/tools/`, the shared page, the home page and the registry.
- **Dependencies**: none new. `tldts` is now also used in the browser, only on pages that need it.
- **Third-party services**: Job Offer Checker looks up the age of domains through the existing WHOIS tool.
- **Server and database**: no change.

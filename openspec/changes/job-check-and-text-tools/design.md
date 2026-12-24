# Design

## Context

Phase 1 left two page patterns: `ServerTool` for one field with an answer from the server, and hand-made pages for browser tools. Phase 2 plans 80 tools in waves, about a third of which turn text into text.

## Goals / Non-Goals

**Goals:** adding a text tool takes a function and a test; a job checker that explains itself and does not send the offer anywhere; a home page that stays usable with 100 tools.

**Non-Goals:** a verdict on whether an offer is real, machine learning, storing offers, favourites.

## Decisions

### One component for text tools
`textTool({ label, example, modes?, extraField?, run })` returns the page component. `run(text, { mode, extra })` returns either results or a message, and may be asynchronous because WebCrypto is. Results are labelled values with their own copy button, and may include a notice. Conversion happens while typing. Input is limited to 1 million characters, so a page cannot freeze by accident.

Alternative: a schema interpreted by one route. That would load all functions on every text tool page. A component per folder keeps the existing loading per page.

### Job offers are read in the browser
The text can hold names, phone numbers and salary, so it is never sent. Only registered domain names from the email and links go to the existing WHOIS endpoint, at most three, leaving out free email providers and well-known platforms. Their registration data is cached like any WHOIS lookup, without a trace of who asked. The page says so.

### Rules with weights, not a score
Each check reports what it found, how strong the sign is, and why. A single strong sign, such as a request for money, gives high risk. Two medium signs also do. One medium sign or three weak ones give medium risk; two weak ones, such as Gmail and WhatsApp, are normal for a small shop. Numbers behind it are not shown, because they would suggest a precision that does not exist.

| Sign | Strength |
|---|---|
| Applicant has to pay | strong |
| Domain registered less than 90 days ago, or not registered at all | strong |
| Link to a bare IP address, to an app file, or with lookalike characters | strong |
| High pay without experience, or very high daily pay | medium |
| Contact through Telegram | medium |
| Free website builder, or a domain made only for recruiting | medium |
| Free email address, WhatsApp, short link, young domain, email and link on different domains | weak |

WhatsApp is weak on purpose: many honest small businesses in Indonesia recruit through it.

Sentences that deny a payment ("tidak dipungut biaya", "never ask for a fee") are skipped, and so are costs the company covers. The rules know Indonesian and English. The salary limits are our own judgement, shown on the page as such.

### Lookalikes use a small table of our own
Unicode's full confusables list is large and flags much ordinary text. We cover Cyrillic, Greek, Armenian, full-width letters and invisible characters. Text that is really written in another script is not flagged.

### MD5 and Base32 are written by hand
Browsers offer neither. Both are short and tested against Node's own implementation or the RFC's examples.

### Only finished tools are listed
Phase 1 lists tools that are not built yet. Listing 65 more would bury the working ones, so phase 2 tools appear when they work.

## Risks / Trade-offs

- [Honest offers get flagged, and scams pass] → every sign has a reason, low risk is never called safe, and manual checks are always offered.
- [Rules age as scammers adapt] → rules sit in one file with examples as tests.
- [The link to AHU can move] → verified on 2026-12-24; it is one constant.

## Migration Plan

No data or configuration changes. Rolling back removes the new pages.

## Open Questions

None.

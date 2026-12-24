# Proposal

## Why

Only DNS Lookup works today. Seven of the 20 tools run entirely in the browser, so they can ship without API keys or new server code, and they cover the most sensitive inputs: passwords, tokens, email headers and photos.

## What Changes

- Seven new tools: Email Header Analyzer, Password Breach Check, Password Generator, EXIF Reader & Remover, JWT Decoder, Dork Builder and Lost Phone Guide.
- Every tool page states where its input is processed.
- The browser may now connect to one outside host, the Pwned Passwords API. Nothing else is opened up.
- Dork Builder supports Google and Bing. DuckDuckGo is left out because it is blocked by major Indonesian providers.

Out of scope: server tools, `safe-fetch` and `cache` (next change), service status badges and `/status` (the change after).

## Capabilities

### New Capabilities

- `email-header-analyzer`: reading raw email headers and pointing out signs of forgery.
- `password-breach-check`: checking a password against known breaches without revealing it.
- `password-generator`: creating strong random passwords.
- `photo-metadata`: showing and removing hidden data in photos.
- `jwt-decoder`: reading a JSON Web Token.
- `dork-builder`: composing search engine queries.
- `lost-phone-guide`: steps to take after losing a phone.

### Modified Capabilities

- `tool-catalog`: tool pages must state where input is processed, and browser tools must not send it.
- `platform-operations`: the Content-Security-Policy allows connections to the Pwned Passwords API.

## Impact

- **Code**: seven folders under `src/tools/`, shared result components, the registry, and the CSP in `next.config.ts`.
- **Dependencies**: `exifreader` for reading photo metadata, loaded only when a photo is chosen.
- **Third-party services**: Pwned Passwords, called from the browser. No key, no licence or attribution duty.
- **Server**: no change.
